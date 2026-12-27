const express=require("express");
const db=require("../config/db");
exports .getAllStudents=async(req,res)=>{
    try{
    const [students]=await db.query("SELECT * FROM students");
    res.status(200).json(students);
    }catch(error){
        res.status(500).json({message:"Error retrieving students",error:error.message});
    }
};

exports.addStudent = async (req, res) => {
    try {
        console.log("ADD STUDENT API CALLED");
        console.log("Received Data:", req.body);

        const {
            admission_number,
            student_name,
            date_of_birth,
            gender,
            class_name,
            section,
            parent_name,
            parent_mobile,
            address
        } = req.body;

        // Validate required fields
        const values = [
            admission_number,
            student_name,
            date_of_birth,
            gender,
            class_name,
            section,
            parent_name,
            parent_mobile,
            address
        ];

        if (values.some(value =>
            typeof value !== "string" ||
            value.trim() === ""
        )) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const sql = `
            INSERT INTO students (
                admission_number,
                student_name,
                date_of_birth,
                gender,
                class_name,
                section,
                parent_name,
                parent_mobile,
                address
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.query(sql, values);

        console.log("Student inserted successfully:", result.insertId);

        return res.status(201).json({
            message: "Student added successfully",
            studentId: result.insertId
        });

    } catch (error) {
        console.error("ADD STUDENT ERROR:", error);
        console.error("MYSQL ERROR CODE:", error.code);
        console.error("MYSQL ERROR MESSAGE:", error.sqlMessage);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Admission number already exists"
            });
        }

        return res.status(500).json({
            message: "Failed to add student",
            error: error.sqlMessage || error.message
        });
    }
};


exports.updateStudent = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            admission_number,
            student_name,
            date_of_birth,
            gender,
            class_name,
            section,
            parent_name,
            parent_mobile,
            address
        } = req.body;

        if (
            !admission_number?.trim() ||
            !student_name?.trim() ||
            !class_name?.trim()
        ) {
            return res.status(400).json({
                message: "Admission number, student name and class are required"
            });
        }

        const [result] = await db.query(
            `UPDATE students SET
                admission_number = ?,
                student_name = ?,
                date_of_birth = ?,
                gender = ?,
                class_name = ?,
                section = ?,
                parent_name = ?,
                parent_mobile = ?,
                address = ?
            WHERE id = ?`,
            [
                admission_number.trim(),
                student_name.trim(),
                date_of_birth || null,
                gender || null,
                class_name.trim(),
                section || null,
                parent_name || null,
                parent_mobile || null,
                address || null,
                id
            ]
        );

        const [students] = await db.query(
            "SELECT id FROM students WHERE id = ?",
            [id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json({
            message: "Student updated successfully"
        });

    } catch (error) {
        console.error("UPDATE STUDENT ERROR:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(400).json({
                message: "Admission number already exists"
            });
        }

        res.status(500).json({
            message: "Error updating student",
            error: error.message
        });
    }
};



exports .deleteStudent=async(req,res)=>{
    try{
        const {id}=req.params;
        const [result]=await db.query("DELETE FROM students WHERE id=?", [id]);
        if(result.affectedRows===0){
            return res.status(404).json({message:"Student not found"});
        }
        res.status(200).json({message:"Student deleted successfully"});
    }catch(error){
        res.status(500).json({message:"Error deleting student",error:error.message});
    }
};



const XLSX = require("xlsx");

exports.bulkUploadStudents = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Please select an Excel or CSV file"
            });
        }

        const workbook = XLSX.read(req.file.buffer, {
            type: "buffer",
            cellDates: true
        });

        const sheet = workbook.Sheets[workbook.SheetNames[0]];

        const rows = XLSX.utils.sheet_to_json(sheet, {
            defval: "",
            raw: true
        });

        if (rows.length === 0) {
            return res.status(400).json({
                message: "The uploaded file is empty"
            });
        }

        const connection = await db.getConnection();

        let inserted = 0;
        const errors = [];

        try {
            await connection.beginTransaction();

            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                const rowNumber = i + 2;

                const admission_number =
                    String(row.admission_number).trim();

                const student_name =
                    String(row.student_name).trim();

                const class_name =
                    String(row.class_name).trim();

                const gender =
                    String(row.gender).trim();

                const parent_mobile =
                    String(row.parent_mobile).trim();

                if (
                    !/^[0-9]{4}$/.test(admission_number) ||
                    !student_name ||
                    !class_name
                ) {
                    errors.push({
                        row: rowNumber,
                        message: "Invalid admission number, student name or class"
                    });
                    continue;
                }

                if (
                    gender &&
                    !["Male", "Female", "Other"].includes(gender)
                ) {
                    errors.push({
                        row: rowNumber,
                        message: "Invalid gender"
                    });
                    continue;
                }

                if (
                    parent_mobile &&
                    !/^[0-9]{10}$/.test(parent_mobile)
                ) {
                    errors.push({
                        row: rowNumber,
                        message: "Parent mobile must contain 10 digits"
                    });
                    continue;
                }

                let date_of_birth = null;

                if (row.date_of_birth) {
                    const value = row.date_of_birth;

                    if (value instanceof Date && !isNaN(value)) {
                        date_of_birth = [
                            value.getFullYear(),
                            String(value.getMonth() + 1).padStart(2, "0"),
                            String(value.getDate()).padStart(2, "0")
                        ].join("-");
                    } else if (
                        typeof value === "string" &&
                        /^\d{4}-\d{2}-\d{2}$/.test(value)
                    ) {
                        date_of_birth = value;
                    } else {
                        errors.push({
                            row: rowNumber,
                            message: "Date of birth must use YYYY-MM-DD format"
                        });
                        continue;
                    }
                }

                try {
                    await connection.query(
                        `INSERT INTO students
                        (admission_number, student_name, date_of_birth,
                        gender, class_name, section, parent_name,
                        parent_mobile, address)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            admission_number,
                            student_name,
                            date_of_birth,
                            gender || null,
                            class_name,
                            row.section || null,
                            row.parent_name || null,
                            parent_mobile || null,
                            row.address || null
                        ]
                    );

                    inserted++;

                } catch (error) {
                    if (error.code === "ER_DUP_ENTRY") {
                        errors.push({
                            row: rowNumber,
                            message: "Admission number already exists"
                        });
                    } else {
                        throw error;
                    }
                }
            }

            await connection.commit();

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        res.status(200).json({
            message: "Bulk upload completed",
            total: rows.length,
            inserted,
            skipped: rows.length - inserted,
            errors
        });

    } catch (error) {
        console.error("BULK UPLOAD ERROR:", error);

        res.status(500).json({
            message: "Unable to upload student file"
        });
    }
};

exports.getNextAdmissionNumber = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT MAX(CAST(admission_number AS UNSIGNED)) AS lastNumber
             FROM students`
        );

        const nextNumber = (Number(rows[0].lastNumber) || 1000) + 1;

        res.status(200).json({
            admission_number: String(nextNumber)
        });

    } catch (error) {
        console.error("ADMISSION NUMBER ERROR:", error);

        res.status(500).json({
            message: "Unable to generate admission number"
        });
    }
};
