import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://mfbyrgrmawgavlsgontj.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mYnlyZ3JtYXdnYXZsc2dvbnRqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzk3OTE3NSwiZXhwIjoyMDg5NTU1MTc1fQ.k-3kTQecPTdT1PfTrtZ2vr9U1TF_socDuP4iuKU_lf4";

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function run() {
  console.log("Fetching all auth users...");
  const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
  
  if (authError) {
    console.error("Failed to fetch users:", authError);
    return;
  }

  for (const user of users) {
    console.log(`Upserting profile for ${user.email}...`);
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.email.split('@')[0],
      avatar_url: user.user_metadata?.avatar_url || ''
    });
    if (error) {
      console.error(`Failed to upsert ${user.email}:`, error);
    } else {
      console.log(`Successfully synced ${user.email}`);
    }
  }
}

run();
