// Creates an administrator who can manage everything, including other admins.
// Usage: npm run create-admin -- <email> <password> ["Full Name"]
const bcrypt = require('bcrypt');
const { query, pool } = require('./config/db');
const { validateEmail, validateName, validatePassword } = require('./utils/validation');

async function main() {
  const [rawEmail, rawPassword, rawName = 'Administrator'] = process.argv.slice(2);
  const email = validateEmail(rawEmail);
  const password = validatePassword(rawPassword);
  const name = validateName(rawName);

  const { rowCount } = await query('SELECT 1 FROM Users WHERE LOWER(email) = $1', [email]);
  if (rowCount) throw new Error(`${email} is already registered`);

  await query(
    "INSERT INTO Users (name, email, password, role, is_platform_admin) VALUES ($1, $2, $3, 'admin', TRUE)",
    [name, email, await bcrypt.hash(password, 10)]
  );
  console.log(`Created administrator ${email}`);
}

main()
  .catch((error) => {
    console.error(`Could not create the administrator: ${error.message}`);
    console.error('Usage: npm run create-admin -- <email> <password> ["Full Name"]');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
