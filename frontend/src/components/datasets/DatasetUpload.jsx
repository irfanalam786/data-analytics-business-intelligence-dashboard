import { useState } from "react";
import api from "../../services/api";

const DatasetUpload = ({ onUploadSuccess }) => {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleUpload = async (event) => {
        event.preventDefault();

        if (!file) {
            setError("Please select a CSV or Excel file");
            return;
        }

        if (!["csv", "xlsx"].includes(
            file.name.split(".").pop().toLowerCase()
        )) {
            setError("Only CSV and XLSX files are supported");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("name", name.trim());
        formData.append("description", description.trim());

        setUploading(true);
        setError("");
        setSuccess("");

        try {
            await api("/datasets/upload", {
                method: "POST",
                body: formData,
            });

            setSuccess("Dataset uploaded successfully!");
            setName("");
            setDescription("");
            setFile(null);

            event.target.reset();

            if (onUploadSuccess) {
                onUploadSuccess();
            }
        } catch (err) {
            setError(err.message || "Dataset upload failed");
        } finally {
            setUploading(false);
        }
    };

    return (
        <form
            className="dashboard-create-form"
            onSubmit={handleUpload}
        >
            <h3>Upload New Dataset</h3>

            <label htmlFor="dataset-name">Dataset Name</label>

            <input
                id="dataset-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter dataset name"
                maxLength={150}
                required
            />

            <label htmlFor="dataset-description">Description</label>

            <textarea
                id="dataset-description"
                value={description}
                onChange={(event) =>
                    setDescription(event.target.value)
                }
                placeholder="Describe your dataset"
            />

            <label htmlFor="dataset-file">
                Select CSV or Excel File
            </label>

            <input
                id="dataset-file"
                type="file"
                accept=".csv,.xlsx"
                onChange={(event) =>
                    setFile(event.target.files[0] || null)
                }
                required
            />

            {error && <p className="stats-error">{error}</p>}
            {success && <p className="stats-message">{success}</p>}

            <button type="submit" disabled={uploading}>
                {uploading ? "Uploading..." : "Upload Dataset"}
            </button>
        </form>
    );
};

export default DatasetUpload;