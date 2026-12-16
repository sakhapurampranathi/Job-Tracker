const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  getApplications, createApplication, updateApplication, deleteApplication, getStats,
} = require("../controllers/applicationController");

const router = express.Router();

router.use(protect); // every route below needs a valid token

router.get("/stats", getStats); // must come before /:id
router.route("/").get(getApplications).post(createApplication);
router.route("/:id").put(updateApplication).delete(deleteApplication);

module.exports = router;