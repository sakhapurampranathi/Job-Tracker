const mongoose = require("mongoose");
const Application = require("../models/Application");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getApplications = async (req, res, next) => {
  try {
    const filter = { user: req.user.id };
    if (req.query.status) filter.status = String(req.query.status);
    if (req.query.search) {
      filter.company = { $regex: escapeRegex(String(req.query.search)), $options: "i" };
    }
    const applications = await Application.find(filter).sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    next(error);
  }
};

const createApplication = async (req, res, next) => {
  try {
    const { company, role, jobLink, status, appliedDate, notes } = req.body;
    if (!company || !role) {
      return res.status(400).json({ message: "Company and role are required" });
    }
    const application = await Application.create({
      user: req.user.id, company, role, jobLink, status, appliedDate, notes,
    });
    res.status(201).json(application);
  } catch (error) {
    next(error);
  }
};

const updateApplication = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid application id" });
    }
    const allowed = ["company", "role", "jobLink", "status", "appliedDate", "notes"];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });
    const application = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updates,
      { new: true, runValidators: true }
    );
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    res.json(application);
  } catch (error) {
    next(error);
  }
};

const deleteApplication = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid application id" });
    }
    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    res.json({ message: "Application deleted" });
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await Application.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    res.json(stats.map((s) => ({ status: s._id, count: s.count })));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getApplications, createApplication, updateApplication, deleteApplication, getStats,
};