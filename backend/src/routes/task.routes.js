const { Router } = require('express');
const taskController = require('../controllers/task.controller');
const { authenticate } = require('../middleware/auth.middleware');
const {
  createTaskRules,
  updateTaskRules,
  taskQueryRules,
  taskIdRule,
  validate,
} = require('../middleware/validate.middleware');

const router = Router();

// All task routes require authentication
router.use(authenticate);

// GET  /tasks        — list with pagination, filter, search
router.get('/', taskQueryRules, validate, taskController.getTasks);

// POST /tasks        — create new task
router.post('/', createTaskRules, validate, taskController.createTask);

// GET  /tasks/:id    — get single task
router.get('/:id', taskIdRule, validate, taskController.getTaskById);

// PUT  /tasks/:id    — update task
router.put('/:id', updateTaskRules, validate, taskController.updateTask);

// DELETE /tasks/:id  — delete task
router.delete('/:id', taskIdRule, validate, taskController.deleteTask);

module.exports = router;
