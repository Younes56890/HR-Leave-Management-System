<?php

namespace Database\Factories;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Arr;
use App\Models\LeaveRequest;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\LeaveRequest>
 */
class LeaveRequestFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
         $start = $this->faker->dateTimeBetween('-1 month', '+1 month');
    $end = (clone $start)->modify('+'.rand(1, 10).' days');

    return [
        'user_id' => User::inRandomOrder()->first()->id,
        'leave_type' => Arr::random(['Annuel', 'Maladie', 'Maternité', 'Exceptionnel']),
        'start_date' => $start->format('Y-m-d'),
        'end_date' => $end->format('Y-m-d'),
        'status' => Arr::random(['pending', 'approved', 'rejected']),
        'comment' => $this->faker->boolean(50) ? $this->faker->sentence() : null,
        'validated_by' => User::inRandomOrder()->first()->id,
    ];
    }
}
