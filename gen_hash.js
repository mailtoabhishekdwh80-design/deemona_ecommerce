const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('Admin@123456!', 12);
console.log(hash);
