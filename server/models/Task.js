const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema(
  {
    // ── Core ───────────────────────────────────────────────────────────────────
    title: {
      type:      String,
      required:  [true, 'Task title is required'],
      trim:      true,
      minlength: [3,   'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type:      String,
      default:   '',
      trim:      true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },

    // ── Status (spec: todo | in-progress | done) ───────────────────────────────
    status: {
      type:    String,
      enum:    {
        values:  ['todo', 'in-progress', 'done'],
        message: 'Status must be todo, in-progress, or done',
      },
      default: 'todo',
    },

    // ── Priority ───────────────────────────────────────────────────────────────
    priority: {
      type:    String,
      enum:    ['low', 'medium', 'high'],
      default: 'medium',
    },

    // ── Scheduling ─────────────────────────────────────────────────────────────
    dueDate: {
      type: Date,
    },

    // ── Relations ──────────────────────────────────────────────────────────────
    /** projectId — maps to the Project model (named 'project' internally) */
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'Project',
    },

    /** assignedTo — the user responsible for this task */
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'User',
    },

    /** createdBy — the admin who created this task */
    createdBy: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: [true, 'createdBy is required'],
    },
  },
  {
    timestamps: true,
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes for common query patterns ──────────────────────────────────────────
TaskSchema.index({ assignedTo: 1, status: 1 });   // member's task list by status
TaskSchema.index({ project: 1, status: 1 });       // project's task board
TaskSchema.index({ createdBy: 1 });
TaskSchema.index({ dueDate: 1 });                  // overdue query support

// ── Virtual: isOverdue ─────────────────────────────────────────────────────────
TaskSchema.virtual('isOverdue').get(function () {
  return this.dueDate && this.status !== 'done' && new Date() > this.dueDate;
});

module.exports = mongoose.model('Task', TaskSchema);
