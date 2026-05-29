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
        // Only create table if it doesn't exist
        if (!Schema::hasTable('hr_settings')) {
            Schema::create('hr_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key')->unique();
                $table->json('value');
                $table->string('category')->default('general');
                $table->text('description')->nullable();
                $table->boolean('is_active')->default(true);
                $table->unsignedBigInteger('updated_by')->nullable();
                $table->timestamps();
                
                $table->foreign('updated_by')->references('id')->on('users')->onDelete('set null');
                $table->index(['category', 'key']);
                $table->index(['category', 'is_active']);
            });
        } else {
            // Table exists, check if we need to add missing columns or constraints
            $this->updateExistingTable();
        }

        // Insert default settings (only if they don't exist)
        $this->insertDefaultSettings();
    }

    /**
     * Update existing table structure if needed
     */
    private function updateExistingTable(): void
    {
        Schema::table('hr_settings', function (Blueprint $table) {
            // Add missing columns if they don't exist
            if (!Schema::hasColumn('hr_settings', 'key')) {
                $table->string('key')->unique();
            }
            if (!Schema::hasColumn('hr_settings', 'value')) {
                $table->json('value');
            }
            if (!Schema::hasColumn('hr_settings', 'category')) {
                $table->string('category')->default('general');
            }
            if (!Schema::hasColumn('hr_settings', 'description')) {
                $table->text('description')->nullable();
            }
            if (!Schema::hasColumn('hr_settings', 'is_active')) {
                $table->boolean('is_active')->default(true);
            }
            if (!Schema::hasColumn('hr_settings', 'updated_by')) {
                $table->unsignedBigInteger('updated_by')->nullable();
            }
        });

        // Add foreign key constraint if it doesn't exist
        $this->addForeignKeyIfNotExists();
        
        // Add indexes if they don't exist
        $this->addIndexesIfNotExist();
    }

    /**
     * Add foreign key constraint if it doesn't exist
     */
    private function addForeignKeyIfNotExists(): void
    {
        $constraintName = 'hr_settings_updated_by_foreign';
        
        $constraintExists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
            WHERE CONSTRAINT_NAME = ? 
            AND TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'hr_settings'
        ", [$constraintName, config('database.connections.mysql.database')]);

        if ($constraintExists[0]->count == 0 && Schema::hasColumn('hr_settings', 'updated_by')) {
            Schema::table('hr_settings', function (Blueprint $table) {
                $table->foreign('updated_by', 'hr_settings_updated_by_foreign')
                      ->references('id')
                      ->on('users')
                      ->onDelete('set null');
            });
        }
    }

    /**
     * Add indexes if they don't exist
     */
    private function addIndexesIfNotExist(): void
    {
        // Check and add category_key index
        $indexExists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.STATISTICS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'hr_settings' 
            AND INDEX_NAME = 'hr_settings_category_key_index'
        ", [config('database.connections.mysql.database')]);

        if ($indexExists[0]->count == 0) {
            Schema::table('hr_settings', function (Blueprint $table) {
                $table->index(['category', 'key'], 'hr_settings_category_key_index');
            });
        }

        // Check and add category_is_active index
        $indexExists2 = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.STATISTICS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'hr_settings' 
            AND INDEX_NAME = 'hr_settings_category_is_active_index'
        ", [config('database.connections.mysql.database')]);

        if ($indexExists2[0]->count == 0) {
            Schema::table('hr_settings', function (Blueprint $table) {
                $table->index(['category', 'is_active'], 'hr_settings_category_is_active_index');
            });
        }
    }

    /**
     * Insert default settings only if they don't exist
     */
    private function insertDefaultSettings(): void
    {
        $defaultSettings = [
            [
                'key' => 'leave_quotas',
                'value' => json_encode(['paid' => 25, 'sick' => 10, 'unpaid' => 5]),
                'category' => 'policies',
                'description' => 'Annual leave quotas by type',
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'key' => 'email_settings',
                'value' => json_encode([
                    'autoNotifications' => true,
                    'managerReminders' => true,
                    'weeklyReports' => false,
                    'monthlyReports' => true
                ]),
                'category' => 'notifications',
                'description' => 'Email notification preferences',
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'key' => 'hr_policies',
                'value' => json_encode([
                    'maxConsecutiveDays' => 15,
                    'minAdvanceNotice' => 14,
                    'maxTeamAbsence' => 30,
                    'autoApprovalLimit' => 3
                ]),
                'category' => 'policies',
                'description' => 'HR business rules and policies',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ];

        foreach ($defaultSettings as $setting) {
            // Only insert if the setting doesn't exist
            $exists = DB::table('hr_settings')
                ->where('key', $setting['key'])
                ->where('category', $setting['category'])
                ->exists();

            if (!$exists) {
                DB::table('hr_settings')->insert($setting);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('hr_settings');
    }
};