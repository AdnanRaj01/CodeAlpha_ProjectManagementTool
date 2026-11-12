// Creates demo users + projects + tasks + comments (great for README screenshots and demos).
//   npm run db:seed
// If demo data already exists: npm run db:reset -- --yes   and then   npm run db:seed
import mongoose from 'mongoose';
import { env, isProd } from '../src/config/env.js';
import User from '../src/models/User.js';
import Project from '../src/models/Project.js';
import Task from '../src/models/Task.js';
import Comment from '../src/models/Comment.js';
import Notification from '../src/models/Notification.js';

const PASSWORD = 'Demo@12345';
const day = (offset) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

const run = async () => {
  if (isProd) {
    console.error('Refused: db:seed is disabled when NODE_ENV=production.');
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(env.mongoUri);
  const { name, host } = mongoose.connection;
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])/.test(host);
  if (!isLocal && !process.argv.includes('--allow-remote')) {
    console.error(`Refused: "${name}" on ${host} is not local. Add --allow-remote if you really want demo data there.`);
    process.exitCode = 1;
    return;
  }
  if (await User.exists({ email: 'ali.demo@gmail.com' })) {
    console.log('Demo data already exists. Run "npm run db:reset -- --yes" first, then "npm run db:seed".');
    return;
  }

  const [ali, sara, omar] = await User.create([
    { name: 'Ali Khan', email: 'ali.demo@gmail.com', password: PASSWORD },
    { name: 'Sara Ahmed', email: 'sara.demo@gmail.com', password: PASSWORD },
    { name: 'Omar Raza', email: 'omar.demo@gmail.com', password: PASSWORD },
  ]);
  const members = (...list) => list.map(([user, role]) => ({ user: user._id, role }));

  const web = await Project.create({
    name: 'Website Redesign', description: 'Redesign the company website for Q1', color: '#6366f1', owner: ali._id,
    members: members([ali, 'owner'], [sara, 'member'], [omar, 'admin']),
  });
  const app = await Project.create({
    name: 'Mobile App Launch', description: 'Ship version 1.0 to the app stores', color: '#22c55e', owner: ali._id,
    members: members([ali, 'owner'], [sara, 'member']),
  });
  await Project.create({
    name: 'Marketing Campaign', description: 'Spring campaign planning and content', color: '#f97316', owner: sara._id,
    members: members([sara, 'owner'], [ali, 'member']),
  });

  // [title, status, priority, dueOffsetDays, assignees, description]
  const rows = [
    ['Collect brand assets', 'done', 'low', -6, [omar], 'Logos, colors and fonts from the design team'],
    ['Wireframes for homepage', 'done', 'medium', -3, [sara], 'Low-fidelity wireframes for desktop and mobile'],
    ['Design homepage', 'in-progress', 'high', 3, [ali, sara], 'Hero section, navbar and footer in Figma'],
    ['Build responsive navbar', 'in-progress', 'medium', 5, [omar], 'Mobile menu, sticky header, active link state'],
    ['Write About Us content', 'review', 'medium', 1, [sara], 'Company story, mission and team section'],
    ['SEO audit', 'review', 'low', 7, [omar], 'Titles, meta descriptions and page speed'],
    ['Fix login bug', 'todo', 'high', -1, [ali], 'Password reset link is not working on Safari'],
    ['Set up analytics', 'todo', 'low', 10, [], 'Add privacy-friendly analytics'],
    ['Deploy website', 'todo', 'high', 14, [ali, omar], 'Deploy frontend and backend to production'],
    ['Accessibility review', 'todo', 'medium', 12, [sara], 'Keyboard navigation and color contrast'],
  ];
  const counters = {};
  const tasks = [];
  for (const [title, status, priority, due, assignees, description] of rows) {
    counters[status] = counters[status] ?? 0;
    tasks.push({
      title, status, priority, description, project: web._id, createdBy: ali._id,
      dueDate: day(due), assignees: assignees.map((u) => u._id), order: counters[status]++,
    });
  }
  const created = await Task.create(tasks);
  const byTitle = Object.fromEntries(created.map((t) => [t.title, t]));

  const appRows = [
    ['Create app icon', 'done', 'low'], ['Push notifications', 'in-progress', 'high'],
    ['Beta testing with 20 users', 'review', 'high'], ['App store screenshots', 'todo', 'medium'],
    ['Write release notes', 'todo', 'low'],
  ];
  const appCounters = {};
  await Task.create(appRows.map(([title, status, priority], i) => {
    appCounters[status] = appCounters[status] ?? 0;
    return { title, status, priority, project: app._id, createdBy: ali._id, dueDate: day(2 + i * 3),
      assignees: [sara._id], order: appCounters[status]++ };
  }));

  await Comment.create([
    { task: byTitle['Design homepage']._id, author: ali._id, text: 'Please finish the hero section by Friday.' },
    { task: byTitle['Design homepage']._id, author: sara._id, text: 'Sure, I will start today. Sharing the first draft tomorrow.' },
    { task: byTitle['Fix login bug']._id, author: omar._id, text: 'I can reproduce it on Safari 17. Looking into it.' },
  ]);

  await Notification.create([
    { recipient: sara._id, type: 'added_to_project', message: 'Ali Khan added you to project "Website Redesign"', link: `/projects/${web._id}` },
    { recipient: sara._id, type: 'task_assigned', message: 'Ali Khan assigned you "Design homepage"', link: `/projects/${web._id}?task=${byTitle['Design homepage']._id}` },
    { recipient: sara._id, type: 'comment_added', message: 'Ali Khan commented on "Design homepage"', link: `/projects/${web._id}?task=${byTitle['Design homepage']._id}` },
  ]);

  console.log('Demo data created.\n');
  console.log('  Owner   ali.demo@gmail.com    /', PASSWORD);
  console.log('  Member  sara.demo@gmail.com   /', PASSWORD);
  console.log('  Admin   omar.demo@gmail.com   /', PASSWORD);
  console.log('\nProjects: Website Redesign (10 tasks), Mobile App Launch (5 tasks), Marketing Campaign');
};

run()
  .catch((err) => {
    console.error('db:seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());