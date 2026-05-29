<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
class LeaveRequest extends Model
{
use HasFactory;
  

    protected $fillable = [
        'user_id',
        'leave_type',
        'start_date',
        'end_date',
        'status',
        'comment',
        'validated_by',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    // Relation avec l'utilisateur qui a fait la demande
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Relation avec le validateur (manager ou RH)
    public function validator()
    {
        return $this->belongsTo(User::class, 'validated_by');
    }

    // Add alias for compatibility with RH component
    public function approver()
    {
        return $this->validator();
    }

    // Helper methods for your existing structure
    public function approve($validatorId, $comment = null)
    {
        $this->update([
            'status' => 'approved',
            'validated_by' => $validatorId,
            'comment' => $comment
        ]);
    }

    public function reject($validatorId, $comment = null)
    {
        $this->update([
            'status' => 'rejected',
            'validated_by' => $validatorId,
            'comment' => $comment
        ]);
    }

    // Accessors for compatibility
    public function getApprovedByAttribute()
    {
        return $this->validated_by;
    }

    public function getDurationAttribute()
    {
        return $this->start_date->diffInDays($this->end_date) + 1;
    }
}