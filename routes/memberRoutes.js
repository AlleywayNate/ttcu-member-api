const { Router } = require("express");
const { body, param, validationResult } = require("express-validator");
const ctrl = require("../controllers/memberController");

const router = Router();

const VALID_TYPES    = ["checking", "savings", "loan", "business"];
const VALID_STATUSES = ["active", "inactive", "frozen"];

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

const createRules = [
  body("first_name").trim().notEmpty().withMessage("first_name is required"),
  body("last_name").trim().notEmpty().withMessage("last_name is required"),
  body("email").isEmail().normalizeEmail().withMessage("valid email is required"),
  body("phone").optional().isMobilePhone().withMessage("invalid phone number"),
  body("member_type").optional().isIn(VALID_TYPES)
    .withMessage(`member_type must be one of: ${VALID_TYPES.join(", ")}`),
  body("status").optional().isIn(VALID_STATUSES)
    .withMessage(`status must be one of: ${VALID_STATUSES.join(", ")}`),
];

const updateRules = [
  param("id").isInt({ min: 1 }).withMessage("id must be a positive integer"),
  body("email").optional().isEmail().normalizeEmail(),
  body("phone").optional().isMobilePhone(),
  body("member_type").optional().isIn(VALID_TYPES),
  body("status").optional().isIn(VALID_STATUSES),
];

router.get("/",           ctrl.getAll);
router.get("/:id",        param("id").isInt(), validate, ctrl.getOne);
router.post("/",          createRules, validate, ctrl.create);
router.patch("/:id",      updateRules,  validate, ctrl.update);
router.delete("/:id",     param("id").isInt(), validate, ctrl.remove);

module.exports = router;
