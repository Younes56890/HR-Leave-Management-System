<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Mark all previous migrations as run without executing them
        $this->markMigrationsAsRun();
    }

    /**
     * Mark problematic migrations as run in the migrations table
     */
    private function markMigrationsAsRun(): void
    {
        $migrations = [
            '2025_07_30_134025_add_analytics_fields_to_leave_requests_table',
            '2025_07_30_134026_create_hr_settings_table',
            '2025_07_30_134026_create_notifications_table',
            '2025_07_30_134027_create_audit_logs_table', // Adjust the timestamp as needed
        ];

        foreach ($migrations as $migration) {
            $exists = DB::table('migrations')
                ->where('migration', $migration)
                ->exists();

            if (!$exists) {
                DB::table('migrations')->insert([
                    'migration' => $migration,
                    'batch' => 1
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remove migration records
        $migrations = [
            '2025_07_30_134025_add_analytics_fields_to_leave_requests_table',
            '2025_07_30_134026_create_hr_settings_table',
            '2025_07_30_134026_create_notifications_table',
            '2025_07_30_134027_create_audit_logs_table',
        ];

        DB::table('migrations')->whereIn('migration', $migrations)->delete();
    }
};