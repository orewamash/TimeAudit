import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'

// Load .env.local manually
const envPath = path.resolve('.env.local')
const envContent = fs.readFileSync(envPath, 'utf-8')
const envVars = {}
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/)
  if (match) {
    envVars[match[1].trim()] = match[2].trim()
  }
})

const supabaseUrl = envVars['NEXT_PUBLIC_SUPABASE_URL']
const supabaseKey = envVars['SUPABASE_SERVICE_ROLE_KEY']

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE URL or SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function setupUser() {
  const email = 'testuser@timeaudit.com'
  const password = 'TestPassword123!'
  
  // Try to create the user
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'Test User' }
  })

  if (error) {
    if (error.message.includes('already been registered') || error.message.includes('already exists')) {
      console.log("Mock user already exists. Attempting to confirm email...")
      
      // Get the user ID to confirm them directly
      const { data: users, error: listError } = await supabase.auth.admin.listUsers()
      if (listError) return console.error(listError)
      
      const user = users.users.find(u => u.email === email)
      if (user) {
        const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
          email_confirm: true,
          password // Reset password just to be sure we know it
        })
        if (updateError) console.error("Update error:", updateError)
        else console.log(`SUCCESS: User ${email} is confirmed! Pass: ${password}`)
      }
    } else {
      console.error("Create User Error:", error)
    }
  } else {
    console.log(`SUCCESS: Mock user created and confirmed! Email: ${email}, Pass: ${password}`)
  }
}

setupUser()
