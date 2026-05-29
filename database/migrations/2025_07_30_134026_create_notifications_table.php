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
        if (!Schema::hasTable('notifications')) {
            Schema::create('notifications', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id');
                $table->string('type'); // info, warning, reminder, update, system
                $table->string('title');
                $table->text('message');
                $table->json('data')->nullable(); // Additional data for the notification
                $table->timestamp('read_at')->nullable();
                $table->unsignedBigInteger('sent_by')->nullable();
                $table->string('action_url')->nullable(); // URL to redirect when clicked
                $table->string('priority')->default('normal'); // low, normal, high, urgent
                $table->boolean('is_system')->default(false); // System vs user-generated
                $table->timestamps();
                
                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
                $table->foreign('sent_by')->references('id')->on('users')->onDelete('set null');
                
                $table->index(['user_id', 'read_at']);
                $table->index(['user_id', 'type']);
                $table->index(['created_at', 'priority']);
            });
        } else {
            // Table exists, check if we need to add missing columns or constraints
            $this->updateExistingTable();
        }
    }

    /**
     * Update existing table structure if needed
     */
    private function updateExistingTable(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            // Add missing columns if they don't exist
            if (!Schema::hasColumn('notifications', 'user_id')) {
                $table->unsignedBigInteger('user_id');
            }
            if (!Schema::hasColumn('notifications', 'type')) {
                $table->string('type');
            }
            if (!Schema::hasColumn('notifications', 'title')) {
                $table->string('title');
            }
            if (!Schema::hasColumn('notifications', 'message')) {
                $table->text('message');
            }
            if (!Schema::hasColumn('notifications', 'data')) {
                $table->json('data')->nullable();
            }
            if (!Schema::hasColumn('notifications', 'read_at')) {
                $table->timestamp('read_at')->nullable();
            }
            if (!Schema::hasColumn('notifications', 'sent_by')) {
                $table->unsignedBigInteger('sent_by')->nullable();
            }
            if (!Schema::hasColumn('notifications', 'action_url')) {
                $table->string('action_url')->nullable();
            }
            if (!Schema::hasColumn('notifications', 'priority')) {
                $table->string('priority')->default('normal');
            }
            if (!Schema::hasColumn('notifications', 'is_system')) {
                $table->boolean('is_system')->default(false);
            }
        });

        // Add foreign key constraints if they don't exist
        $this->addForeignKeysIfNotExist();
        
        // Add indexes if they don't exist
        $this->addIndexesIfNotExist();
    }

    /**
     * Add foreign key constraints if they don't exist
     */
    private function addForeignKeysIfNotExist(): void
    {
        // Check for user_id foreign key
        $userFkExists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
            WHERE CONSTRAINT_NAME = 'notifications_user_id_foreign'
            AND TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'notifications'
        ", [config('database.connections.mysql.database')]);

        if ($userFkExists[0]->count == 0 && Schema::hasColumn('notifications', 'user_id')) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->foreign('user_id', 'notifications_user_id_foreign')
                      ->references('id')
                      ->on('users')
                      ->onDelete('cascade');
            });
        }

        // Check for sent_by foreign key
        $sentByFkExists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
            WHERE CONSTRAINT_NAME = 'notifications_sent_by_foreign'
            AND TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'notifications'
        ", [config('database.connections.mysql.database')]);

        if ($sentByFkExists[0]->count == 0 && Schema::hasColumn('notifications', 'sent_by')) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->foreign('sent_by', 'notifications_sent_by_foreign')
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
        $database = config('database.connections.mysql.database');
        
        // Check and add user_id_read_at index
        $index1Exists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.STATISTICS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'notifications' 
            AND INDEX_NAME = 'notifications_user_id_read_at_index'
        ", [$database]);

        if ($index1Exists[0]->count == 0) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->index(['user_id', 'read_at'], 'notifications_user_id_read_at_index');
            });
        }

        // Check and add user_id_type index
        $index2Exists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.STATISTICS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'notifications' 
            AND INDEX_NAME = 'notifications_user_id_type_index'
        ", [$database]);

        if ($index2Exists[0]->count == 0) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->index(['user_id', 'type'], 'notifications_user_id_type_index');
            });
        }

        // Check and add created_at_priority index
        $index3Exists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.STATISTICS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'notifications' 
            AND INDEX_NAME = 'notifications_created_at_priority_index'
        ", [$database]);

        if ($index3Exists[0]->count == 0) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->index(['created_at', 'priority'], 'notifications_created_at_priority_index');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};