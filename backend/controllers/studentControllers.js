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

exports.updateStudent=async(req,res)=>{
    try{
        const {id}=req.params;
        const {addmission_number,student_name,date_of_birth,gender,class_name,section,parent_name,parent_mobile,address} = req.body;
        const values=[addmission_number,student_name,date_of_birth,gender,class_name,section,parent_name,parent_mobile,address,id];
        if (values.some(value=>
            typeof value!="string"||value.trim()==="")){
                return res.status(400).json({message:"All fields are required"});
        }
        const [result]=await db.query("UPDATE students SET admission_number=?,student_name=?,date_of_birth=?,gender=?,class_name=?,section=?,parent_name=?,parent_mobile=?,address=? WHERE id=?",values);
        if(result.affectedRows===0){
            return res.status(404).json({message:"Student not found"});
        }
        res.status(200).json({message:"Student updated successfully"});
    }catch(error){
        if(error.code==="ER_DUP_ENTRY"){
            return res.status(400).json({message:"Admission number already exists"});
        }   
        res.status(500).json({message:"Error updating student",error:error.message});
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
