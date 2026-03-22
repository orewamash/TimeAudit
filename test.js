import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://mfbyrgrmawgavlsgontj.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mYnlyZ3JtYXdnYXZsc2dvbnRqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzk3OTE3NSwiZXhwIjoyMDg5NTU1MTc1fQ.k-3kTQecPTdT1PfTrtZ2vr9U1TF_socDuP4iuKU_lf4";

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .limit(1);

  if (error) {
    console.error("Categories API Error:", error);
  } else {
    console.log("Categories OK:", data.length);
  }

  const { data: goals, error: goalsError } = await supabase
    .from("goals")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1);

  if (goalsError) {
    console.error("Goals API Error:", goalsError);
  } else {
    console.log("Goals OK:", goals ? goals.length : 0);
  }
}

test();
