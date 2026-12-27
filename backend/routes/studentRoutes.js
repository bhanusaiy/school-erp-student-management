const express = require("express");

const router = express.Router();
const multer = require("multer");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowed = /\.(xlsx|csv)$/i.test(file.originalname);

        if (allowed) {
            cb(null, true);
        } else {
            cb(new Error("Only Excel and CSV files are allowed"));
        }
    }
});

const {
    getAllStudents,
    addStudent,
    updateStudent,
    deleteStudent,
     bulkUploadStudents,
     getNextAdmissionNumber
} = require("../controllers/studentControllers");

router.get("/", getAllStudents);

router.post("/", addStudent);

router.put("/:id", updateStudent);

router.delete("/:id", deleteStudent);

router.post(
    "/bulk-upload",
    upload.single("file"),
    bulkUploadStudents
);
router.get("/next-admission-number", getNextAdmissionNumber);

module.exports = router;