<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
     public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Add columns only if they don't exist
            if (!Schema::hasColumn('users', 'phone')) {
                $table->string('phone')->nullable()->after('email');
            }
            if (!Schema::hasColumn('users', 'hire_date')) {
                $table->date('hire_date')->nullable()->after('phone');
            }
            if (!Schema::hasColumn('users', 'status')) {
                $table->string('status')->default('active')->after('hire_date');
            }
            if (!Schema::hasColumn('users', 'emergency_contact')) {
                $table->string('emergency_contact')->nullable()->after('status');
            }
            if (!Schema::hasColumn('users', 'address')) {
                $table->text('address')->nullable()->after('emergency_contact');
            }
            if (!Schema::hasColumn('users', 'preferences')) {
                $table->json('preferences')->nullable()->after('address');
            }
            if (!Schema::hasColumn('users', 'notification_settings')) {
                $table->json('notification_settings')->nullable()->after('preferences');
            }
            if (!Schema::hasColumn('users', 'dashboard_settings')) {
                $table->json('dashboard_settings')->nullable()->after('notification_settings');
            }
        });

        // Handle foreign key constraint separately and safely
        if (Schema::hasColumn('users', 'manager_id')) {
            // Check if foreign key already exists
            $foreignKeys = DB::select("
                SELECT CONSTRAINT_NAME 
                FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
                WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = 'users' 
                AND COLUMN_NAME = 'manager_id' 
                AND REFERENCED_TABLE_NAME IS NOT NULL
            ");

            // Only add foreign key if it doesn't exist
            if (empty($foreignKeys)) {
                try {
                    Schema::table('users', function (Blueprint $table) {
                        $table->foreign('manager_id')->references('id')->on('users')->onDelete('set null');
                    });
                } catch (Exception $e) {
                    // Log the error but don't fail the migration
                    \Log::warning('Could not add foreign key constraint for manager_id: ' . $e->getMessage());
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Drop foreign key first if it exists
            try {
                $table->dropForeign(['manager_id']);
            } catch (Exception $e) {
                // Foreign key might not exist, continue
            }

            // Drop columns if they exist
            $columnsToCheck = [
                'phone', 'hire_date', 'status', 'emergency_contact', 
                'address', 'preferences', 'notification_settings', 'dashboard_settings'
            ];

            foreach ($columnsToCheck as $column) {
                if (Schema::hasColumn('users', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
