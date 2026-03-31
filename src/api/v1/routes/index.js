const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.routes");
const studentRoutes = require("./student.routes"); 
const teacherRoutes = require("./teacher.routes");
const attendanceRoutes = require("./attendance.routes");
const feeRoutes = require("./fee.routes"); 
const timetableRoutes = require("./timetable.routes");
const examRoutes = require("./exam.routes");
const academicRoutes   = require("./academic.routes"); 
const communicationRoutes = require("./communication.routes");
const portalRoutes = require("./portal.routes"); 

router.use("/auth", authRoutes);
router.use("/students", studentRoutes);       
router.use("/teachers",teacherRoutes);     
router.use("/attendance",attendanceRoutes);
router.use("/fees",feeRoutes);
router.use("/timetable",timetableRoutes);
router.use("/exams",examRoutes);
router.use("/academic",   academicRoutes);
router.use("/communication", communicationRoutes); 
router.use("/portal",portalRoutes);  

module.exports = router;