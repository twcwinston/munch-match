const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const connectionString = 'postgresql://postgres:9mLKnUCCSGt8ChKi@db.wtormnawomtqlcmenwgx.supabase.co:5432/postgres';

async function seedDatabase() {
  const client = new Client({ 
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    console.log('Connecting to Supabase...');
    await client.connect();
    console.log('Connected!');
    
    // First, delete existing meals
    console.log('Deleting existing meals...');
    const deleteResult = await client.query('DELETE FROM meals');
    console.log(`Deleted ${deleteResult.rowCount} existing meals.`);
    
    // Read the seed file
    const seedPath = path.join(__dirname, 'seed_meals.sql');
    let seedSQL = fs.readFileSync(seedPath, 'utf8');
    
    // Fix the JSON syntax: convert '{"item","item2"}' to '["item","item2"]'
    // This regex finds '{...}' patterns that are JSONB values and converts them to arrays
    seedSQL = seedSQL.replace(/'(\{[^}]*\})'/g, (match, content) => {
      // Convert {a,b,c} to ["a","b","c"]
      if (content === '{}') {
        return "'[]'";
      }
      // Extract items from {item1,item2}
      const items = content.slice(1, -1).split(',').map(s => s.replace(/"/g, '').trim());
      return `'${JSON.stringify(items)}'`;
    });
    
    // Execute the seed SQL
    console.log('Running seed SQL...');
    await client.query(seedSQL);
    
    // Count inserted meals
    const countResult = await client.query('SELECT COUNT(*) FROM meals');
    console.log(`Total meals in database: ${countResult.rows[0].count}`);
    
    console.log('Seeding complete!');
  } catch (err) {
    console.error('Error:', err.message);
    console.error('Details:', err.detail || 'none');
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedDatabase();
