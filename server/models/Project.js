const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    // ── Core fields ────────────────────────────────────────────────────────────
    title: {
      type:      String,
      required:  [true, 'Project title is required'],
      trim:      true,
      minlength: [3,  'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type:      String,
      default:   '',
      trim:      true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },

    // ── Ownership ──────────────────────────────────────────────────────────────
    createdBy: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: [true, 'Project must have a creator'],
    },

    // ── Membership ─────────────────────────────────────────────────────────────
    // $addToSet guarantees no duplicates at the DB level.
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref:  'User',
      },
    ],

    // ── Status ─────────────────────────────────────────────────────────────────
    status: {
      type:    String,
      enum:    ['active', 'archived', 'completed'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    // Virtual: task count is populated on-demand via aggregation
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Index for fast user-scoped queries ─────────────────────────────────────────
ProjectSchema.index({ createdBy: 1 });
ProjectSchema.index({ members: 1 });

// ── Ensure creator is always in the members list ───────────────────────────────
ProjectSchema.pre('save', function (next) {
  const creatorId = this.createdBy?.toString();
  const alreadyMember = this.members.some((m) => m.toString() === creatorId);
  if (!alreadyMember) this.members.push(this.createdBy);
  next();
});

module.exports = mongoose.model('Project', ProjectSchema);
