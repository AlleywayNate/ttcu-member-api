const express = require('express');
const router = express.Router();
const {
  getAllMembers,
  getMemberById,
  createMember,
  updateBalance,
  validateMember,
  validateBalanceUpdate
} = require('../controllers/memberController');

router.get('/', getAllMembers);
router.get('/:id', getMemberById);
router.post('/', validateMember, createMember);
router.put('/:id/balance', validateBalanceUpdate, updateBalance);

module.exports = router;
