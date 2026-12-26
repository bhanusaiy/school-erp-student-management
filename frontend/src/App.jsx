
import { useCallback, useEffect, useState } from "react";

import {
    getAllStudents,
    addStudent,
    updateStudent,
    deleteStudent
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
    const [successMessage, setSuccessMessage] = useState("");

    const fetchStudents = useCallback(async () => {
        try {
            setLoading(true);
            setPageError("");

            const response = await getAllStudents();
            setStudents(response.data);
        } catch (err) {
            setPageError(
                err.response?.data?.message ||
                "Unable to load student records. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);

    const resetForm = () => {
        setForm({ ...initialForm });
        setEditingId(null);
        setError("");
    };

    const openAddForm = () => {
        resetForm();
        setSuccessMessage("");
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        resetForm();
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previousForm) => ({
            ...previousForm,
            [name]: value
        }));
    };

    const handleMobileChange = (e) => {
        const digitsOnly = e.target.value.replace(/\D/g, "");

        if (digitsOnly.length <= 10) {
            setForm((previousForm) => ({
                ...previousForm,
                parent_mobile: digitsOnly
            }));
        }
    };

    const validateForm = () => {
        if (!/^[0-9]{10}$/.test(form.parent_mobile)) {
            return "Parent mobile number must contain exactly 10 digits.";
        }

        if (!form.admission_number.trim()) {
            return "Admission number is required.";
        }

        if (!form.student_name.trim()) {
            return "Student name is required.";
        }

        return "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccessMessage("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        try {
            setSaving(true);

            const studentData = {
                ...form,
                admission_number: form.admission_number.trim(),
                student_name: form.student_name.trim(),
                parent_name: form.parent_name.trim(),
                class_name: form.class_name.trim(),
                section: form.section.trim(),
                address: form.address.trim()
            };

            if (editingId !== null) {
                await updateStudent(editingId, studentData);
                setSuccessMessage("Student updated successfully.");
            } else {
                await addStudent(studentData);
                setSuccessMessage("Student added successfully.");
            }

            closeForm();
            await fetchStudents();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save student details. Please try again."
            );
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
        setError("");
        setSuccessMessage("");
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this student?"
        );

        if (!confirmed) return;

        try {
            setPageError("");
            setSuccessMessage("");

            await deleteStudent(id);

            setSuccessMessage("Student deleted successfully.");
            await fetchStudents();

        } catch (err) {
            setPageError(
                err.response?.data?.message ||
                "Unable to delete student. Please try again."
            );
        }
    };

    const filteredStudents = students.filter((student) => {
        const query = search.trim().toLowerCase();

        const studentName = (student.student_name || "").toLowerCase();
        const admissionNumber =
            (student.admission_number || "").toLowerCase();

        return (
            studentName.includes(query) ||
            admissionNumber.includes(query)
        );
    });

    return (
        <div className="container">
            <header>
                <div>
                    <h1>School ERP</h1>
                    <p>Student Management System</p>
                </div>

                <button
                    className="add-btn"
                    onClick={openAddForm}
                >
                    + Add Student
                </button>
            </header>

            <section className="stats">
                <div className="stat-card">
                    <h3>Total Students</h3>
                    <h2>{students.length}</h2>
                </div>
            </section>

            {successMessage && (
                <p className="success">{successMessage}</p>
            )}

            {pageError && (
                <p className="error">{pageError}</p>
            )}

            {showForm && (
                <div
                    className="modal-overlay"
                    onClick={closeForm}
                >
                    <section
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <h2>
                                {editingId !== null
                                    ? "Edit Student"
                                    : "Add New Student"}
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

                        <form onSubmit={handleSubmit}>
                            <div className="form-grid">
                                {fields.map(([name, label]) => (
                                    <div className="field" key={name}>
                                        <label htmlFor={name}>
                                            {label} *
                                        </label>

                                        {name === "address" ? (
                                            <textarea
                                                id={name}
                                                name={name}
                                                value={form[name]}
                                                onChange={handleChange}
                                                required
                                            />
                                        ) : (
                                            <input
                                                id={name}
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
                                                maxLength={
                                                    name === "parent_mobile"
                                                        ? 10
                                                        : undefined
                                                }
                                                minLength={
                                                    name === "parent_mobile"
                                                        ? 10
                                                        : undefined
                                                }
                                                pattern={
                                                    name === "parent_mobile"
                                                        ? "[0-9]{10}"
                                                        : undefined
                                                }
                                                placeholder={
                                                    name === "parent_mobile"
                                                        ? "Enter 10-digit mobile number"
                                                        : ""
                                                }
                                                inputMode={
                                                    name === "parent_mobile"
                                                        ? "numeric"
                                                        : undefined
                                                }
                                                required
                                            />
                                        )}
                                    </div>
                                ))}

                                <div className="field">
                                    <label htmlFor="gender">Gender *</label>

                                    <select
                                        id="gender"
                                        name="gender"
                                        value={form.gender}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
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
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId !== null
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
                                        <td
                                            colSpan="9"
                                            className="empty-message"
                                        >
                                            {search
                                                ? "No matching students found"
                                                : "No students available"}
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
