<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use App\Models\LeaveRequest;

class LeaveRequestApproved extends Mailable
{
    use Queueable, SerializesModels;

    public $leaveRequest;

    public function __construct(LeaveRequest $leaveRequest)
    {
        $this->leaveRequest = $leaveRequest;
    }

    public function build()
    {
        return $this->subject('Demande de Congé Approuvée ✅')
                    ->view('emails.leave-request-approved')
                    ->with([
                        'employeeName' => $this->leaveRequest->user->name,
                        'leaveType' => $this->leaveRequest->leave_type,
                        'startDate' => $this->leaveRequest->start_date,
                        'endDate' => $this->leaveRequest->end_date,
                        'managerName' => $this->leaveRequest->validator->name ?? 'Manager',
                    ]);
    }
}