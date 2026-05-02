// backend/config/supabase.js
const { createClient } = require('@supabase/supabase-js');
// NOTE: We no longer rely on dotenv since the keys are hardcoded.
// require('dotenv').config(); 

// Using the provided keys directly for client initialization
const supabaseUrl = "https://rdzwuyyabcbmqmwdlchj.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJkend1eXlhYmNibXFtd2RsY2hqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MTEwNTQsImV4cCI6MjA3NDM4NzA1NH0.NhLecaZdWKFgVGaDzeBr_sz_c_FIDNAZWnY8ufoycxQ";

// Initialize the Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;
