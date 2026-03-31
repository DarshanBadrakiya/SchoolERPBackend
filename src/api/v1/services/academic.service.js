const AcademicYear = require("../../../models/AcademicYear.model");
const Class = require("../../../models/Class.model");
const Subject = require("../../../models/Subject.model");
const Teacher = require("../../../models/Teacher.model");
const ApiError = require("../../../utils/ApiError");
const logger = require("../../../config/logger.config");

// ════════════════════════════════════════════════════════════
// ACADEMIC YEAR SERVICES
// ════════════════════════════════════════════════════════════

const createAcademicYear = async (data, createdBy) => {
  const existing = await AcademicYear.findOne({ name: data.name });
  if (existing) throw new ApiError(409, `Academic year '${data.name}' already exists.`);

  if (new Date(data.endDate) <= new Date(data.startDate)) {
    throw new ApiError(400, "End date must be after start date.");
  }

  const academicYear = await AcademicYear.create({ ...data, createdBy });
  logger.info(`✅ Academic year created: ${academicYear.name}`);
  return academicYear;
};

const getAllAcademicYears = async () => {
  return await AcademicYear.find()
    .populate("createdBy", "firstName lastName")
    .sort({ startDate: -1 });
};

const getAcademicYearById = async (id) => {
  const year = await AcademicYear.findById(id).populate("createdBy", "firstName lastName");
  if (!year) throw new ApiError(404, "Academic year not found.");
  return year;
};

const getActiveAcademicYear = async () => {
  const year = await AcademicYear.findOne({ isActive: true });
  if (!year) throw new ApiError(404, "No active academic year found.");
  return year;
};

const updateAcademicYear = async (id, data) => {
  const year = await AcademicYear.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!year) throw new ApiError(404, "Academic year not found.");
  logger.info(`✅ Academic year updated: ${year.name}`);
  return year;
};

const setActiveAcademicYear = async (id) => {
  // Deactivate all other years first
  await AcademicYear.updateMany(
    { _id: { $ne: id } },
    { isActive: false, status: "completed" }
  );

  // Activate the selected year
  const year = await AcademicYear.findByIdAndUpdate(
    id,
    { isActive: true, status: "active" },
    { new: true }
  );

  if (!year) throw new ApiError(404, "Academic year not found.");
  logger.info(`✅ Active academic year set: ${year.name}`);
  return year;
};

const addHoliday = async (id, holidayData) => {
  const year = await AcademicYear.findById(id);
  if (!year) throw new ApiError(404, "Academic year not found.");

  // Check holiday not already on same date
  const duplicate = year.holidays.find(
    (h) => new Date(h.date).toDateString() === new Date(holidayData.date).toDateString()
  );
  if (duplicate) throw new ApiError(409, `Holiday already exists on this date: ${duplicate.name}`);

  year.holidays.push(holidayData);
  await year.save();

  logger.info(`✅ Holiday added: ${holidayData.name}`);
  return year;
};

const removeHoliday = async (yearId, holidayId) => {
  const year = await AcademicYear.findById(yearId);
  if (!year) throw new ApiError(404, "Academic year not found.");

  year.holidays = year.holidays.filter((h) => h._id.toString() !== holidayId);
  await year.save();

  logger.info(`🗑️ Holiday removed: ${holidayId}`);
  return year;
};

const deleteAcademicYear = async (id) => {
  const year = await AcademicYear.findById(id);
  if (!year) throw new ApiError(404, "Academic year not found.");
  if (year.isActive) throw new ApiError(400, "Cannot delete the active academic year.");

  // Check if classes exist under this year
  const classCount = await Class.countDocuments({ academicYear: id });
  if (classCount > 0) {
    throw new ApiError(400, "Cannot delete academic year with existing classes.");
  }

  await AcademicYear.findByIdAndDelete(id);
  logger.info(`🗑️ Academic year deleted: ${year.name}`);
};

// ════════════════════════════════════════════════════════════
// CLASS SERVICES
// ════════════════════════════════════════════════════════════

const createClass = async (data, createdBy) => {
  // Validate academic year exists
  const year = await AcademicYear.findById(data.academicYear);
  if (!year) throw new ApiError(404, "Academic year not found.");

  // Check duplicate class name in same year
  const existing = await Class.findOne({
    name: data.name,
    academicYear: data.academicYear,
  });
  if (existing) {
    throw new ApiError(409, `Class '${data.name}' already exists for this academic year.`);
  }

  // Validate class teacher IDs in sections
  if (data.sections) {
    for (const section of data.sections) {
      if (section.classTeacher) {
        const teacher = await Teacher.findById(section.classTeacher);
        if (!teacher) throw new ApiError(404, `Teacher not found for section ${section.name}.`);
      }
    }
  }

  const cls = await Class.create({ ...data, createdBy });
  await cls.populate("academicYear", "name");

  logger.info(`✅ Class created: ${cls.name} | Year: ${year.name}`);
  return cls;
};

const getAllClasses = async (query) => {
  const { academicYear, isActive } = query;

  const filter = {};
  if (academicYear) filter.academicYear = academicYear;
  if (isActive !== undefined) filter.isActive = isActive === "true";

  return await Class.find(filter)
    .populate("academicYear", "name isActive")
    .populate("sections.classTeacher", "employeeId")
    .sort({ orderIndex: 1, name: 1 });
};

const getClassById = async (id) => {
  const cls = await Class.findById(id)
    .populate("academicYear", "name isActive")
    .populate({
      path: "sections.classTeacher",
      select: "employeeId",
      populate: { path: "user", select: "firstName lastName" },
    })
    .populate({
      path: "subjects",
      select: "name code type category totalMarks",
    });

  if (!cls) throw new ApiError(404, "Class not found.");
  return cls;
};

const updateClass = async (id, data) => {
  const cls = await Class.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).populate("academicYear", "name");

  if (!cls) throw new ApiError(404, "Class not found.");
  logger.info(`✅ Class updated: ${cls.name}`);
  return cls;
};

const addSection = async (classId, sectionData) => {
  const cls = await Class.findById(classId);
  if (!cls) throw new ApiError(404, "Class not found.");

  // Check duplicate section name
  const duplicate = cls.sections.find(
    (s) => s.name.toUpperCase() === sectionData.name.toUpperCase()
  );
  if (duplicate) throw new ApiError(409, `Section '${sectionData.name}' already exists.`);

  if (sectionData.classTeacher) {
    const teacher = await Teacher.findById(sectionData.classTeacher);
    if (!teacher) throw new ApiError(404, "Teacher not found.");
  }

  cls.sections.push(sectionData);
  await cls.save();

  logger.info(`✅ Section added: ${sectionData.name} to Class ${cls.name}`);
  return cls;
};

const removeSection = async (classId, sectionId) => {
  const cls = await Class.findById(classId);
  if (!cls) throw new ApiError(404, "Class not found.");

  cls.sections = cls.sections.filter((s) => s._id.toString() !== sectionId);
  await cls.save();

  logger.info(`🗑️ Section removed: ${sectionId} from Class ${cls.name}`);
  return cls;
};

const deleteClass = async (id) => {
  const cls = await Class.findByIdAndDelete(id);
  if (!cls) throw new ApiError(404, "Class not found.");
  logger.info(`🗑️ Class deleted: ${cls.name}`);
};

// ════════════════════════════════════════════════════════════
// SUBJECT SERVICES
// ════════════════════════════════════════════════════════════

const createSubject = async (data, createdBy) => {
  // Validate academic year
  const year = await AcademicYear.findById(data.academicYear);
  if (!year) throw new ApiError(404, "Academic year not found.");

  // Check duplicate code in same year
  const existing = await Subject.findOne({
    code: data.code.toUpperCase(),
    academicYear: data.academicYear,
  });
  if (existing) {
    throw new ApiError(409, `Subject code '${data.code}' already exists for this academic year.`);
  }

  // Validate passing marks
  if (data.passingMarks > data.totalMarks) {
    throw new ApiError(400, "Passing marks cannot exceed total marks.");
  }

  // Validate teacher IDs
  if (data.teachers && data.teachers.length > 0) {
    const teacherIds = data.teachers.map((t) => t.teacher);
    const teachers = await Teacher.find({ _id: { $in: teacherIds } });
    if (teachers.length !== teacherIds.length) {
      throw new ApiError(400, "One or more teacher IDs are invalid.");
    }
  }

  const subject = await Subject.create({ ...data, createdBy });

  // Add subject to class if class exists
  await Class.findOneAndUpdate(
    { name: data.class, academicYear: data.academicYear },
    { $addToSet: { subjects: subject._id } }
  );

  await subject.populate([
    { path: "academicYear", select: "name" },
    {
      path: "teachers.teacher",
      select: "employeeId",
      populate: { path: "user", select: "firstName lastName" },
    },
  ]);

  logger.info(`✅ Subject created: ${subject.name} (${subject.code})`);
  return subject;
};

const getAllSubjects = async (query) => {
  const { class: studentClass, academicYear, category, type, isActive } = query;

  const filter = {};
  if (studentClass) filter.class = studentClass;
  if (academicYear) filter.academicYear = academicYear;
  if (category) filter.category = category;
  if (type) filter.type = type;
  if (isActive !== undefined) filter.isActive = isActive === "true";

  return await Subject.find(filter)
    .populate("academicYear", "name")
    .populate({
      path: "teachers.teacher",
      select: "employeeId",
      populate: { path: "user", select: "firstName lastName" },
    })
    .sort({ name: 1 });
};

const getSubjectById = async (id) => {
  const subject = await Subject.findById(id)
    .populate("academicYear", "name")
    .populate({
      path: "teachers.teacher",
      select: "employeeId subjects",
      populate: { path: "user", select: "firstName lastName" },
    });

  if (!subject) throw new ApiError(404, "Subject not found.");
  return subject;
};

const updateSubject = async (id, data) => {
  if (data.passingMarks && data.totalMarks && data.passingMarks > data.totalMarks) {
    throw new ApiError(400, "Passing marks cannot exceed total marks.");
  }

  const subject = await Subject.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).populate("academicYear", "name");

  if (!subject) throw new ApiError(404, "Subject not found.");
  logger.info(`✅ Subject updated: ${subject.name}`);
  return subject;
};

const assignTeacherToSubject = async (subjectId, teacherData) => {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new ApiError(404, "Subject not found.");

  const teacher = await Teacher.findById(teacherData.teacher);
  if (!teacher) throw new ApiError(404, "Teacher not found.");

  // Check not already assigned to same section
  const duplicate = subject.teachers.find(
    (t) =>
      t.teacher.toString() === teacherData.teacher &&
      t.section === (teacherData.section || null)
  );
  if (duplicate) throw new ApiError(409, "Teacher already assigned to this subject/section.");

  subject.teachers.push(teacherData);
  await subject.save();

  logger.info(`✅ Teacher ${teacherData.teacher} assigned to Subject ${subject.name}`);
  return subject;
};

const removeTeacherFromSubject = async (subjectId, teacherId) => {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new ApiError(404, "Subject not found.");

  subject.teachers = subject.teachers.filter(
    (t) => t.teacher.toString() !== teacherId
  );
  await subject.save();

  logger.info(`🗑️ Teacher removed from Subject: ${subject.name}`);
  return subject;
};

const deleteSubject = async (id) => {
  const subject = await Subject.findById(id);
  if (!subject) throw new ApiError(404, "Subject not found.");

  // Remove from class subjects list
  await Class.findOneAndUpdate(
    { name: subject.class, academicYear: subject.academicYear },
    { $pull: { subjects: subject._id } }
  );

  await Subject.findByIdAndDelete(id);
  logger.info(`🗑️ Subject deleted: ${subject.name}`);
};

module.exports = {
  // Academic Year
  createAcademicYear,
  getAllAcademicYears,
  getAcademicYearById,
  getActiveAcademicYear,
  updateAcademicYear,
  setActiveAcademicYear,
  addHoliday,
  removeHoliday,
  deleteAcademicYear,
  // Class
  createClass,
  getAllClasses,
  getClassById,
  updateClass,
  addSection,
  removeSection,
  deleteClass,
  // Subject
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  assignTeacherToSubject,
  removeTeacherFromSubject,
  deleteSubject,
};