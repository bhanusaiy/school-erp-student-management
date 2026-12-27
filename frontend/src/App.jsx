
import { useCallback, useEffect, useState } from "react";

import {
    getAllStudents,
    addStudent,
    updateStudent,
    deleteStudent,
    bulkUploadStudents,
    getNextAdmissionNumber
} from "./services/studentServices";

import "./App.css";

const initialForm = {
    admission_number: "",
    student_name: "",
    date_of_birth: "",
    gender: "",
    class_name: "",
    section: "",
    parent_name: "",
    parent_mobile: "",
    address: ""
};

const fields = [
    ["admission_number", "Admission Number"],
    ["student_name", "Student Name"],
    ["date_of_birth", "Date of Birth"],
    ["class_name", "Class"],
    ["section", "Section"],
    ["parent_name", "Parent Name"],
    ["parent_mobile", "Parent Mobile Number"],
    ["address", "Address"]
];

function App() {
    const [students, setStudents] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [pageError, setPageError] = useState("");

    const [fieldErrors, setFieldErrors] = useState({});
    const [touched, setTouched] = useState({});

    const [toast, setToast] = useState({
        message: "",
        type: ""
    });

    const showToast = (message, type = "success") => {
        setToast({ message, type });

        setTimeout(() => {
            setToast({ message: "", type: "" });
        }, 3000);
    };

    const fetchStudents = useCallback(async () => {
        try {
            setLoading(true);
            setPageError("");

            const response = await getAllStudents();
            setStudents(response.data);
        } catch (err) {
            setPageError("Unable to load students");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);

    const validateField = (name, value) => {
        const trimmedValue = String(value || "").trim();

        if (!trimmedValue) {
            if (editingId) {
                return "";
            }

            return `${
                fields.find(([fieldName]) => fieldName === name)?.[1] || "Gender"
            } is required`;
        }

        if (name === "admission_number") {
            if (!/^[0-9]{4}$/.test(trimmedValue)) {
                return "Admission number must contain exactly 4 digits";
            }

            const duplicate = students.some(
                (student) =>
                    String(student.admission_number || "").trim() === trimmedValue &&
                    student.id !== editingId
            );

            if (duplicate) {
                return "Admission number already exists";
            }
        }

        if (
            name === "parent_mobile" &&
            !/^[0-9]{10}$/.test(trimmedValue)
        ) {
            return "Enter exactly 10 digits";
        }

        return "";
    };
const handleBulkUpload = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    try {
        const response = await bulkUploadStudents(file);

        alert(
            `Upload completed!\nInserted: ${response.data.inserted}\nSkipped: ${response.data.skipped}`
        );

        console.log("Upload result:", response.data);

        await fetchStudents();

    } catch (error) {
        console.log("BULK UPLOAD ERROR:", error);

        console.log("SERVER RESPONSE:", error.response?.data);

        alert(
            error.response?.data?.message ||
            error.response?.data?.error ||
            error.message ||
            "Bulk upload failed"
        );
    }

    e.target.value = "";
};

    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
        setError("");
        setFieldErrors({});
        setTouched({});
    };

    const openAddForm = () => {
        resetForm();
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        resetForm();
    };

    const handleChange = (e) => {
        const { name } = e.target;
        let { value } = e.target;
        
        if (name === "admission_number") {
            value = value.replace(/\D/g, "").slice(0, 4);
        }

        setForm((previousForm) => ({
            ...previousForm,
            [name]: value
        }));

        if (touched[name] || fieldErrors[name]) {
            setFieldErrors((previousErrors) => ({
                ...previousErrors,
                [name]: validateField(name, value)
            }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;

        setTouched((previousTouched) => ({
            ...previousTouched,
            [name]: true
        }));

        setFieldErrors((previousErrors) => ({
            ...previousErrors,
            [name]: validateField(name, value)
        }));
    };

    const handleMobileChange = (e) => {
        const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);

        setForm((previousForm) => ({
            ...previousForm,
            parent_mobile: digitsOnly
        }));

        if (touched.parent_mobile || fieldErrors.parent_mobile) {
            setFieldErrors((previousErrors) => ({
                ...previousErrors,
                parent_mobile: validateField("parent_mobile", digitsOnly)
            }));
        }
    };
    const generateAdmissionNumber = async () => {
    try {
        const response = await getNextAdmissionNumber();

        setForm(prev => ({
            ...prev,
            admission_number: response.data.admission_number
        }));

    } catch (error) {
        showToast("Unable to generate admission number", "error");
    }
};

    const validateForm = () => {
        const errors = {};

        fields.forEach(([name]) => {
            errors[name] = validateField(name, form[name]);
        });

        errors.gender = validateField("gender", form.gender);

        const allFieldNames = [
            ...fields.map(([name]) => name),
            "gender"
        ];

        setTouched(
            Object.fromEntries(
                allFieldNames.map((name) => [name, true])
            )
        );

        setFieldErrors(errors);

        return !Object.values(errors).some(Boolean);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);

            if (editingId) {
                await updateStudent(editingId, form);
                showToast("Student updated successfully!");
            } else {
                await addStudent(form);
                showToast("Student added successfully!");
            }

            closeForm();
            await fetchStudents();

        } catch (err) {
            const message =
                err.response?.data?.message || "Something went wrong";

            if (
                message.toLowerCase().includes("admission") ||
                message.toLowerCase().includes("duplicate")
            ) {
                setFieldErrors((previousErrors) => ({
                    ...previousErrors,
                    admission_number: "Admission number already exists"
                }));

                setTouched((previousTouched) => ({
                    ...previousTouched,
                    admission_number: true
                }));
            } else {
                showToast(message, "error");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (student) => {
        setForm({
            admission_number: student.admission_number || "",
            student_name: student.student_name || "",
            date_of_birth: student.date_of_birth
                ? String(student.date_of_birth).slice(0, 10)
                : "",
            gender: student.gender || "",
            class_name: student.class_name || "",
            section: student.section || "",
            parent_name: student.parent_name || "",
            parent_mobile: student.parent_mobile || "",
            address: student.address || ""
        });

        setEditingId(student.id);
        setFieldErrors({});
        setTouched({});
        setError("");
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this student?"
        );

        if (!confirmDelete) return;

        try {
            await deleteStudent(id);
            showToast("Student deleted successfully!");
            await fetchStudents();
        } catch (err) {
            showToast("Unable to delete student", "error");
        }
    };

    const filteredStudents = students.filter((student) => {
        const query = search.trim().toLowerCase();

        return (
            (student.student_name || "").toLowerCase().includes(query) ||
            (student.admission_number || "").toLowerCase().includes(query)
        );
    });

    const getFieldClass = (name) =>
        fieldErrors[name] ? "invalid" : "";

    return (
        <div className="container">

            {toast.message && (
                <div className={`toast ${toast.type}`}>
                    <span>
                        {toast.type === "success" ? "✓" : "!"}
                    </span>
                    {toast.message}
                </div>
            )}

            <header>
                <div>
                    <h1>School ERP</h1>
                    <p>Student Management System</p>
                </div>

                <button className="add-btn" onClick={openAddForm}>
                    + Add Student
                </button>
            </header>

            <section className="stats">
                <div className="stat-card">
                    <h3>Total Students</h3>
                    <h2>{students.length}</h2>
                </div>
            </section>

            {pageError && (
                <p className="error">{pageError}</p>
            )}

            {showForm && (
                <div className="modal-overlay" onClick={closeForm}>
                    <section
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <h2>
                                {editingId ? "Edit Student" : "Add New Student"}
                            </h2>

                            <button
                                type="button"
                                className="close-btn"
                                onClick={closeForm}
                                aria-label="Close popup"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} noValidate>
                            <div className="form-grid">

                                {fields.map(([name, label]) => (
                                    <div className="field" key={name}>
                                        <label>{label} *</label>

                                        {name === "address" ? (
                                            <textarea
                                                name={name}
                                                value={form[name]}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                className={getFieldClass(name)}
                                            />
                                        ) : (
                                            <input
                                                type={
                                                    name === "date_of_birth"
                                                        ? "date"
                                                        : name === "parent_mobile"
                                                            ? "tel"
                                                            : "text"
                                                }
                                                name={name}
                                                value={form[name]}
                                                onChange={
                                                    name === "parent_mobile"
                                                        ? handleMobileChange
                                                        : handleChange
                                                }
                                                onBlur={handleBlur}
                                                className={getFieldClass(name)}
                                                maxLength={
                                                    name === "admission_number"
                                                        ? 4
                                                        : name === "parent_mobile"
                                                            ? 10
                                                            : undefined
                                                }
                                                inputMode={
                                                    name === "admission_number" ||
                                                    name === "parent_mobile"
                                                        ? "numeric"
                                                        : undefined
                                                }
                                                placeholder={
                                                    name === "admission_number"
                                                        ? "Enter 4-digit admission number"
                                                        : name === "parent_mobile"
                                                            ? "Enter 10-digit mobile number"
                                                            : ""
                                                }
                                            />
                                        )}

                                        {fieldErrors[name] && (
                                            <small className="field-error">
                                                {fieldErrors[name]}
                                            </small>
                                        )}
                                    </div>
                                ))}

                                <div className="field">
                                    <label>Gender *</label>

                                    <select
                                        name="gender"
                                        value={form.gender}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={getFieldClass("gender")}
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                   <label className="upload-button">
                                     <input
        type="file"
        accept=".xlsx,.csv"
        onChange={handleBulkUpload}
        hidden
    />
    Upload Students
</label>

   
                                    {fieldErrors.gender && (
                                        <small className="field-error">
                                            {fieldErrors.gender}
                                        </small>
                                    )}
                                </div>

                            </div>

                            {error && (
                                <p className="error">{error}</p>
                            )}

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-btn"
                                    onClick={closeForm}
                                >
                                    Cancel
                                </button>

                                <button type="submit" disabled={saving}>
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Student"
                                            : "Save Student"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            <section className="table-card">
                <div className="table-header">
                    <h2>Student Records</h2>

                    <input
                        type="search"
                        placeholder="Search name or admission number..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {loading ? (
                    <p>Loading students...</p>
                ) : (
                    <div className="table-scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>Admission No.</th>
                                    <th>Student Name</th>
                                    <th>DOB</th>
                                    <th>Gender</th>
                                    <th>Class</th>
                                    <th>Section</th>
                                    <th>Parent Name</th>
                                    <th>Mobile</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredStudents.map((student) => (
                                    <tr key={student.id}>
                                        <td>{student.admission_number}</td>
                                        <td>{student.student_name}</td>
                                        <td>
                                            {student.date_of_birth
                                                ? String(student.date_of_birth).slice(0, 10)
                                                : ""}
                                        </td>
                                        <td>{student.gender}</td>
                                        <td>{student.class_name}</td>
                                        <td>{student.section}</td>
                                        <td>{student.parent_name}</td>
                                        <td>{student.parent_mobile}</td>
                                        <td>
                                            <button
                                                onClick={() => handleEdit(student)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="delete"
                                                onClick={() => handleDelete(student.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}

                                {filteredStudents.length === 0 && (
                                    <tr>
                                        <td colSpan="9" className="empty-message">
                                            No students found
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default App;
