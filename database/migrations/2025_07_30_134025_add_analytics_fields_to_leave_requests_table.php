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
        Schema::table('leave_requests', function (Blueprint $table) {
            if (!Schema::hasColumn('leave_requests', 'approved_by')) {
                $table->unsignedBigInteger('approved_by')->nullable()->after('status');
            }
            if (!Schema::hasColumn('leave_requests', 'approved_at')) {
                $table->timestamp('approved_at')->nullable()->after('approved_by');
            }
            if (!Schema::hasColumn('leave_requests', 'comment')) {
                $table->text('comment')->nullable()->after('approved_at');
            }
            if (!Schema::hasColumn('leave_requests', 'is_emergency')) {
                $table->boolean('is_emergency')->default(false)->after('comment');
            }
            if (!Schema::hasColumn('leave_requests', 'documents')) {
                $table->json('documents')->nullable()->after('is_emergency');
            }
            if (!Schema::hasColumn('leave_requests', 'processing_time')) {
                $table->integer('processing_time')->nullable()->after('documents')->comment('Processing time in days');
            }
            if (!Schema::hasColumn('leave_requests', 'validator_comment')) {
                $table->text('validator_comment')->nullable()->after('processing_time');
            }
        });

        // Add foreign key constraint with proper checking
        $this->addForeignKeyIfNotExists();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('leave_requests', function (Blueprint $table) {
            // Drop foreign key first if it exists
            $this->dropForeignKeyIfExists('leave_requests_approved_by_foreign');

            // Drop columns if they exist
            $columnsToCheck = [
                'validator_comment', 'processing_time', 'documents', 
                'is_emergency', 'comment', 'approved_at', 'approved_by'
            ];

            foreach ($columnsToCheck as $column) {
                if (Schema::hasColumn('leave_requests', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }

    /**
     * Add foreign key constraint if it doesn't already exist
     */
    private function addForeignKeyIfNotExists(): void
    {
        if (!Schema::hasColumn('leave_requests', 'approved_by')) {
            return;
        }

        $constraintName = 'leave_requests_approved_by_foreign';
        
        // Check if foreign key constraint already exists
        $constraintExists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
            WHERE CONSTRAINT_NAME = ? 
            AND TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'leave_requests'
        ", [$constraintName, config('database.connections.mysql.database')]);

        if ($constraintExists[0]->count == 0) {
            Schema::table('leave_requests', function (Blueprint $table) {
                $table->foreign('approved_by', 'leave_requests_approved_by_foreign')
                      ->references('id')
                      ->on('users')
                      ->onDelete('set null');
            });
        }
    }

    /**
     * Drop foreign key constraint if it exists
     */
    private function dropForeignKeyIfExists(string $constraintName): void
    {
        $constraintExists = DB::select("
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
            WHERE CONSTRAINT_NAME = ? 
            AND TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'leave_requests'
        ", [$constraintName, config('database.connections.mysql.database')]);

        if ($constraintExists[0]->count > 0) {
            Schema::table('leave_requests', function (Blueprint $table) use ($constraintName) {
                $table->dropForeign($constraintName);
            });
        }
    }
};