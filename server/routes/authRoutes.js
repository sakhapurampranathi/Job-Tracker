const express = require("express");
const { register, login } = require("../controllers/authController");

const authRoutes = express.Router();

authRoutes.post("/register", (req, res, next) => {
  register(req, res, next);
});

authRoutes.post("/login", (req, res, next) => {
  login(req, res, next);
});

module.exports = authRoutes;