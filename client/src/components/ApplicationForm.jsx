import { useState } from "react";

const STATUSES = ["Applied", "Online Test", "Interview", "Offer", "Rejected"];

export default function ApplicationForm({ initialData, onSubmit, onCancel }) {
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState({
    company: initialData?.company || "",
    role: initialData?.role || "",
    jobLink: initialData?.jobLink || "",
    status: initialData?.status || "Applied",
    appliedDate: initialData?.appliedDate || today,
    notes: initialData?.notes || "",
  });

  const [errors, setErrors] = useState({ company: "", role: "" });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const nextErrors = { company: "", role: "" };
    let hasError = false;

    if (!formData.company.trim()) {
      nextErrors.company = "Company is required";
      hasError = true;
    }
    if (!formData.role.trim()) {
      nextErrors.role = "Role is required";
      hasError = true;
    }

    setErrors(nextErrors);

    if (hasError) return;

    onSubmit({
      company: formData.company.trim(),
      role: formData.role.trim(),
      jobLink: formData.jobLink,
      status: formData.status,
      appliedDate: formData.appliedDate,
      notes: formData.notes,
    });
  };

  const handleCancel = () => {
    if (onCancel) onCancel();
  };

  return (
    <form className="application-form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="company">Company <span className="required">*</span></label>
        <input
          id="company"
          name="company"
          type="text"
          placeholder="Enter company name"
          value={formData.company}
          onChange={handleChange}
        />
        {errors.company && <span className="error-msg">{errors.company}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="role">Role <span className="required">*</span></label>
        <input
          id="role"
          name="role"
          type="text"
          placeholder="Enter job role"
          value={formData.role}
          onChange={handleChange}
        />
        {errors.role && <span className="error-msg">{errors.role}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="jobLink">Job Link</label>
        <input
          id="jobLink"
          name="jobLink"
          type="url"
          placeholder="https://example.com/job"
          value={formData.jobLink}
          onChange={handleChange}
        />
      </div>

      <div className="form-field">
        <label htmlFor="status">Status</label>
        <select id="status" name="status" value={formData.status} onChange={handleChange}>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="appliedDate">Applied Date</label>
        <input
          id="appliedDate"
          name="appliedDate"
          type="date"
          value={formData.appliedDate}
          onChange={handleChange}
        />
      </div>

      <div className="form-field">
        <label htmlFor="notes">Notes</label>
        <textarea
          id="notes"
          name="notes"
          placeholder="Add notes..."
          value={formData.notes}
          onChange={handleChange}
          maxLength={500}
        />
        <span className="char-count">
          {formData.notes.length}/500
        </span>
      </div>

      <div className="form-actions">
        <button type="submit">Submit</button>
        <button type="button" onClick={handleCancel}>Cancel</button>
      </div>
    </form>
  );
}
