const Timetable = require("../../../models/Timetable.model");
const Teacher = require("../../../models/Teacher.model");
const ApiError = require("../../../utils/ApiError");
const logger = require("../../../config/logger.config");

// ── Helper: check teacher conflicts ──────────────────────
// Makes sure a teacher isn't assigned two classes at the same time
const checkTeacherConflicts = async (schedule, excludeTimetableId = null) => {
  const conflicts = [];

  for (const daySchedule of schedule) {
    if (daySchedule.isHoliday) continue;

    for (const period of daySchedule.periods) {
      if (!period.teacher || period.type !== "class") continue;

      // Find any other timetable where this teacher is assigned
      // to the same day + overlapping time
      const query = {
        isActive: true,
        "schedule.day": daySchedule.day,
        "schedule.periods": {
          $elemMatch: {
            teacher: period.teacher,
            startTime: period.startTime,
            type: "class",
          },
        },
      };

      if (excludeTimetableId) {
        query._id = { $ne: excludeTimetableId };
      }

      const conflicting = await Timetable.findOne(query).select("class section");
      if (conflicting) {
        conflicts.push(
          `Teacher conflict on ${daySchedule.day} at ${period.startTime} ` +
          `— already assigned to Class ${conflicting.class}-${conflicting.section}`
        );
      }
    }
  }

  return conflicts;
};

// ── Create Timetable ──────────────────────────────────────
const createTimetable = async (data, createdBy) => {
  // 1. Check if active timetable already exists for this class/section/year
  const existing = await Timetable.findOne({
    class: data.class,
    section: data.section.toUpperCase(),
    academicYear: data.academicYear,
    isActive: true,
  });

  if (existing) {
    throw new ApiError(
      409,
      `Active timetable already exists for Class ${data.class}-${data.section}. ` +
      `Deactivate it first or update the existing one.`
    );
  }

  // 2. Validate teacher IDs exist
  const teacherIds = [];
  data.schedule.forEach((day) => {
    day.periods?.forEach((period) => {
      if (period.teacher) teacherIds.push(period.teacher);
    });
  });

  if (teacherIds.length > 0) {
    const teachers = await Teacher.find({ _id: { $in: teacherIds } });
    if (teachers.length !== new Set(teacherIds.map(String)).size) {
      throw new ApiError(400, "One or more teacher IDs are invalid.");
    }
  }

  // 3. Check teacher conflicts
  const conflicts = await checkTeacherConflicts(data.schedule);
  if (conflicts.length > 0) {
    throw new ApiError(409, `Teacher scheduling conflicts found: ${conflicts.join("; ")}`);
  }

  // 4. Normalize section to uppercase
  data.section = data.section.toUpperCase();

  const timetable = await Timetable.create({ ...data, createdBy });

  await timetable.populate([
    { path: "createdBy", select: "firstName lastName" },
    { path: "schedule.periods.teacher", select: "employeeId", populate: { path: "user", select: "firstName lastName" } },
  ]);

  logger.info(`✅ Timetable created: Class ${data.class}-${data.section} | ${data.academicYear}`);
  return timetable;
};

// ── Get All Timetables ────────────────────────────────────
const getAllTimetables = async (query) => {
  const {
    class: studentClass, section,
    academicYear, isActive,
  } = query;

  const filter = {};
  if (studentClass) filter.class = studentClass;
  if (section) filter.section = section.toUpperCase();
  if (academicYear) filter.academicYear = academicYear;
  if (isActive !== undefined) filter.isActive = isActive === "true";

  const timetables = await Timetable.find(filter)
    .populate("createdBy", "firstName lastName")
    .select("-schedule") // exclude full schedule in list view
    .sort({ createdAt: -1 });

  return timetables;
};

// ── Get Timetable by ID ───────────────────────────────────
const getTimetableById = async (id) => {
  const timetable = await Timetable.findById(id)
    .populate("createdBy", "firstName lastName")
    .populate({
      path: "schedule.periods.teacher",
      select: "employeeId subjects",
      populate: { path: "user", select: "firstName lastName" },
    });

  if (!timetable) throw new ApiError(404, "Timetable not found.");
  return timetable;
};

// ── Get Active Timetable for a Class ─────────────────────
const getActiveTimetable = async (studentClass, section, academicYear) => {
  const filter = {
    class: studentClass,
    section: section.toUpperCase(),
    isActive: true,
  };
  if (academicYear) filter.academicYear = academicYear;

  const timetable = await Timetable.findOne(filter)
    .populate({
      path: "schedule.periods.teacher",
      select: "employeeId subjects",
      populate: { path: "user", select: "firstName lastName" },
    });

  if (!timetable) {
    throw new ApiError(404, `No active timetable found for Class ${studentClass}-${section}.`);
  }

  return timetable;
};

// ── Update Full Timetable ─────────────────────────────────
const updateTimetable = async (id, data, updatedBy) => {
  const timetable = await Timetable.findById(id);
  if (!timetable) throw new ApiError(404, "Timetable not found.");

  // Check teacher conflicts if schedule is being updated
  if (data.schedule) {
    const conflicts = await checkTeacherConflicts(data.schedule, id);
    if (conflicts.length > 0) {
      throw new ApiError(409, `Teacher scheduling conflicts: ${conflicts.join("; ")}`);
    }
  }

  const updated = await Timetable.findByIdAndUpdate(
    id,
    { ...data, updatedBy },
    { new: true, runValidators: true }
  ).populate({
    path: "schedule.periods.teacher",
    select: "employeeId",
    populate: { path: "user", select: "firstName lastName" },
  });

  logger.info(`✅ Timetable updated: ${id}`);
  return updated;
};

// ── Update Single Day Schedule ────────────────────────────
const updateDaySchedule = async (timetableId, dayData, updatedBy) => {
  const timetable = await Timetable.findById(timetableId);
  if (!timetable) throw new ApiError(404, "Timetable not found.");

  // Find the day in schedule
  const dayIndex = timetable.schedule.findIndex((d) => d.day === dayData.day);

  if (dayIndex === -1) {
    // Day doesn't exist — add it
    timetable.schedule.push(dayData);
  } else {
    // Day exists — update it
    timetable.schedule[dayIndex] = {
      ...timetable.schedule[dayIndex].toObject(),
      ...dayData,
    };
  }

  timetable.updatedBy = updatedBy;
  await timetable.save();

  logger.info(`✅ Day schedule updated: ${dayData.day} in timetable ${timetableId}`);
  return timetable;
};

// ── Get Teacher's Timetable ───────────────────────────────
const getTeacherTimetable = async (teacherId) => {
  // Find all active timetables where this teacher has periods
  const timetables = await Timetable.find({
    isActive: true,
    "schedule.periods.teacher": teacherId,
  }).select("class section academicYear schedule");

  // Extract only the periods assigned to this teacher
  const teacherSchedule = [];

  timetables.forEach((tt) => {
    tt.schedule.forEach((day) => {
      day.periods.forEach((period) => {
        if (period.teacher?.toString() === teacherId.toString()) {
          teacherSchedule.push({
            class: tt.class,
            section: tt.section,
            day: day.day,
            periodNumber: period.periodNumber,
            startTime: period.startTime,
            endTime: period.endTime,
            subject: period.subject,
            room: period.room,
          });
        }
      });
    });
  });

  // Group by day for easier frontend rendering
  const grouped = teacherSchedule.reduce((acc, item) => {
    if (!acc[item.day]) acc[item.day] = [];
    acc[item.day].push(item);
    return acc;
  }, {});

  return grouped;
};

// ── Get Today's Schedule ──────────────────────────────────
const getTodaySchedule = async (studentClass, section) => {
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const today = days[new Date().getDay()];

  if (today === "sunday") {
    return { day: today, message: "No classes on Sunday", periods: [] };
  }

  const timetable = await Timetable.findOne({
    class: studentClass,
    section: section.toUpperCase(),
    isActive: true,
  }).populate({
    path: "schedule.periods.teacher",
    select: "employeeId",
    populate: { path: "user", select: "firstName lastName" },
  });

  if (!timetable) throw new ApiError(404, "No active timetable found.");

  const todaySchedule = timetable.schedule.find((d) => d.day === today);
  if (!todaySchedule) {
    return { day: today, message: "No schedule found for today", periods: [] };
  }

  return {
    day: today,
    class: timetable.class,
    section: timetable.section,
    isHoliday: todaySchedule.isHoliday,
    holidayReason: todaySchedule.holidayReason,
    periods: todaySchedule.periods,
  };
};

// ── Deactivate Timetable ──────────────────────────────────
const deactivateTimetable = async (id, updatedBy) => {
  const timetable = await Timetable.findByIdAndUpdate(
    id,
    { isActive: false, updatedBy },
    { new: true }
  );
  if (!timetable) throw new ApiError(404, "Timetable not found.");
  logger.info(`✅ Timetable deactivated: ${id}`);
  return timetable;
};

// ── Delete Timetable ──────────────────────────────────────
const deleteTimetable = async (id) => {
  const timetable = await Timetable.findByIdAndDelete(id);
  if (!timetable) throw new ApiError(404, "Timetable not found.");
  logger.info(`🗑️ Timetable deleted: ${id}`);
};

module.exports = {
  createTimetable,
  getAllTimetables,
  getTimetableById,
  getActiveTimetable,
  updateTimetable,
  updateDaySchedule,
  getTeacherTimetable,
  getTodaySchedule,
  deactivateTimetable,
  deleteTimetable,
};