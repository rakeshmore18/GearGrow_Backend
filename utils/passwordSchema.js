const passwordValidator = require('password-validator');

// Create a schema
const schema = new passwordValidator();

// Add properties to the schema
schema
.is().min(8)                                    // Minimum length 8
.is().max(15)                                   // 👈 Maximum length 15
.has().uppercase()                              // Must have uppercase letters
.has().lowercase()                              // Must have lowercase letters
.has().digits(1)                                // Must have at least 1 digit
.has().symbols(1)                               // Must have at least 1 special character
.has().not().spaces();                          // Should not have spaces

module.exports = schema;