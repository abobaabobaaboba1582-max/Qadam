// Вставьте сюда данные вашего проекта из Supabase → Settings → API
const SUPABASE_URL = 'https://szlywkvxtrfoyisnpwcg.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6bHl3a3Z4dHJmb3lpc25wd2NnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2NDc2MDUsImV4cCI6MjEwMDIyMzYwNX0._pYwwpD3lFWc-35NPbU033S9fVyqZqr7vidSaQN6-Ls';

// Глобальный клиент, используется в js/app.js
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
