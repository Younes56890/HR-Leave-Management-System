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
        Schema::create('leave_balances', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->year('year');
            $table->string('leave_type'); // paid, sick, unpaid
            $table->integer('allocated')->default(0); // Days allocated for the year
            $table->integer('used')->default(0); // Days used
            $table->integer('pending')->default(0); // Days in pending requests
            $table->integer('carried_over')->default(0); // Days carried from previous year
            $table->date('last_updated');
            $table->timestamps();
            
            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            
            $table->unique(['user_id', 'year', 'leave_type']);
            $table->index(['user_id', 'year']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leave_balances');
    }
};
