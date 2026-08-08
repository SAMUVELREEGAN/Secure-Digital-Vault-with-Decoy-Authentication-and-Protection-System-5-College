const User = require('./models/User');
const Admin = require('./models/Admin');
const VaultItem = require('./models/VaultItem');
const { encrypt } = require('./utils/encryption');

async function seedDatabase() {
  console.log('Running database seed...');

  // Default Admin — upsert without duplicates
  const adminEmail = 'test@gamil.com';
  let admin = await Admin.findOne({ email: adminEmail });
  if (!admin) {
    admin = await Admin.create({
      name: 'System Admin',
      email: adminEmail,
      password: '123',
    });
    console.log(`✓ Admin created: ${adminEmail} / 123`);
  } else {
    console.log(`✓ Admin already exists: ${adminEmail}`);
  }

  // Default User — upsert without duplicates
  const userEmail = 'user@vault.com';
  let user = await User.findOne({ email: userEmail });
  if (!user) {
    user = await User.create({
      name: 'Demo User',
      email: userEmail,
      password: 'user123',
      decoyPassword: 'decoy123',
      recoveryQuestion: 'What is your favorite color?',
      recoveryAnswer: 'blue',
      phone: '9876543210',
    });
    console.log(`✓ User created: ${userEmail} / user123 (decoy: decoy123)`);
  } else {
    console.log(`✓ User already exists: ${userEmail}`);
  }

  // Seed sample vault items for demo user if none exist
  const realCount = await VaultItem.countDocuments({ user: user._id, isDecoy: false });
  if (realCount === 0) {
    await VaultItem.insertMany([
      {
        user: user._id,
        title: 'Bank Account Details',
        description: 'Confidential banking information',
        content: encrypt('Account: 1234567890 | IFSC: BANK0001 | PIN: ****'),
        category: 'credential',
        isDecoy: false,
      },
      {
        user: user._id,
        title: 'Personal Notes',
        description: 'Private notes',
        content: encrypt('Meeting with lawyer on Friday. Documents in safe.'),
        category: 'note',
        isDecoy: false,
      },
    ]);
    console.log('✓ Sample real vault items created');
  }

  const decoyCount = await VaultItem.countDocuments({ user: user._id, isDecoy: true });
  if (decoyCount === 0) {
    await VaultItem.insertMany([
      {
        user: user._id,
        title: 'Shopping List',
        description: 'Grocery items',
        content: encrypt('Milk, Bread, Eggs, Butter'),
        category: 'note',
        isDecoy: true,
      },
      {
        user: user._id,
        title: 'Movie Recommendations',
        description: 'Watch later',
        content: encrypt('Inception, Interstellar, The Matrix'),
        category: 'note',
        isDecoy: true,
      },
    ]);
    console.log('✓ Sample decoy vault items created');
  }

  console.log('Database seed completed.');
}

module.exports = seedDatabase;
