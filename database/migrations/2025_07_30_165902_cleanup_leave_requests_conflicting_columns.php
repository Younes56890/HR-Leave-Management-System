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
        Schema::table('leave_requests', function (Blueprint $table) {
            // Remove conflicting columns that were added by previous migration
            $columnsToRemove = [
                'approved_by',
                'approved_at', 
                'is_emergency',
                'documents',
                'processing_time',
                'validator_comment'
            ];

            foreach ($columnsToRemove as $column) {
                if (Schema::hasColumn('leave_requests', $column)) {
                    // Drop foreign key first if it exists
                    if ($column === 'approved_by') {
                        try {
                            $table->dropForeign(['approved_by']);
                        } catch (Exception $e) {
                            // Foreign key might not exist
                        }
                    }
                    $table->dropColumn($column);
                }
            }

            // Keep only the columns you need that don't conflict
            // Add reason if it doesn't exist (since your model might need it)
            if (!Schema::hasColumn('leave_requests', 'reason')) {
                $table->text('reason')->nullable()->after('end_date');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('leave_requests', function (Blueprint $table) {
            // Re-add the columns if needed (optional)
            $table->unsignedBigInteger('approved_by')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->boolean('is_emergency')->default(false);
            $table->json('documents')->nullable();
            $table->integer('processing_time')->nullable();
            $table->text('validator_comment')->nullable();
            
            $table->foreign('approved_by')->references('id')->on('users')->onDelete('set null');
        });
    }
};
