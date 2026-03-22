import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'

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

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkDB() {
  const { data, error } = await supabase.from('profiles').select('id').limit(1)
  if (error) {
    console.log("Error querying profiles:", error.message)
  } else {
    console.log("PROFILES TABLE EXISTS!")
  }

  const { data: logs, error: lErr } = await supabase.from('log_entries').select('id').limit(1)
  if (lErr) {
    console.log("Error querying log_entries:", lErr.message)
  } else {
    console.log("LOG INTRIES TABLE EXISTS!")
  }
}
checkDB()
