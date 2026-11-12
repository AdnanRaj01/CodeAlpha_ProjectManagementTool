// Deletes ALL data (users, projects, tasks, comments, notifications) for a fresh start.
//   npm run db:reset             -> shows what would be deleted (deletes nothing)
//   npm run db:reset -- --yes    -> really deletes
// Collections and indexes are kept. Disabled when NODE_ENV=production.
import mongoose from 'mongoose';
import { env, isProd } from '../src/config/env.js';
import User from '../src/models/User.js';
import Project from '../src/models/Project.js';
import Task from '../src/models/Task.js';
import Comment from '../src/models/Comment.js';
import Notification from '../src/models/Notification.js';

const MODELS = [User, Project, Task, Comment, Notification];
const confirmed = process.argv.includes('--yes');

const run = async () => {
  if (isProd) {
    console.error('Refused: db:reset is disabled when NODE_ENV=production.');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(env.mongoUri);
  const { name, host } = mongoose.connection;
  console.log(`Database: "${name}" on ${host}`);

  // Safety: never wipe a remote database (e.g. MongoDB Atlas) by accident
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])/.test(host);
  if (!isLocal && !process.argv.includes('--allow-remote')) {
    console.error('\nRefused: this is NOT a local database. Add --allow-remote only if you are 100% sure.');
    process.exitCode = 1;
    return;
  }

  for (const Model of MODELS) {
    const count = await Model.countDocuments();
    console.log(`  ${Model.collection.name.padEnd(15)} ${count} documents`);
  }

  if (!confirmed) {
    console.log('\nNothing was deleted. To delete ALL of the above, run:\n  npm run db:reset -- --yes');
    return;
  }

  for (const Model of MODELS) await Model.deleteMany({});
  console.log('\nDone. All users, projects, tasks, comments and notifications were deleted.');
};

run()
  .catch((err) => {
    console.error('db:reset failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());