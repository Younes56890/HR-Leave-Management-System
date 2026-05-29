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
        Schema::create('company_holidays', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->date('date');
            $table->year('year');
            $table->string('type')->default('public'); // public, company, department
            $table->string('department')->nullable(); // For department-specific holidays
            $table->text('description')->nullable();
            $table->boolean('is_recurring')->default(false); // If it repeats yearly
            $table->boolean('is_active')->default(true);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
            
            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            
            $table->index(['date', 'is_active']);
            $table->index(['year', 'type']);
            $table->index(['department', 'date']);
        });

        // Insert common French holidays
        DB::table('company_holidays')->insert([
            ['name' => 'Jour de l\'An', 'date' => '2025-01-01', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Fête du Travail', 'date' => '2025-05-01', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Victoire 1945', 'date' => '2025-05-08', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Fête Nationale', 'date' => '2025-07-14', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Assomption', 'date' => '2025-08-15', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Toussaint', 'date' => '2025-11-01', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Armistice', 'date' => '2025-11-11', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Noël', 'date' => '2025-12-25', 'year' => 2025, 'type' => 'public', 'is_recurring' => true, 'created_at' => now(), 'updated_at' => now()]
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('company_holidays');
    }
};