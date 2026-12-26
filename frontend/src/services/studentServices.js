import axios from "axios";

const API = "http://localhost:5000/api/students";

export const getAllStudents = () => {
    return axios.get(API);
};

export const addStudent = (data) => {
    return axios.post(API, data);
};

export const updateStudent = (id, data) => {
    return axios.put(`${API}/${id}`, data);
};

export const deleteStudent = (id) => {
    return axios.delete(`${API}/${id}`);
};