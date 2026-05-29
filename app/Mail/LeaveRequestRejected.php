<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use App\Models\LeaveRequest;

class LeaveRequestRejected extends Mailable
{
    use Queueable, SerializesModels;

    public $leaveRequest;
    public $rejectionReason;

    public function __construct(LeaveRequest $leaveRequest, $rejectionReason)
    {
        $this->leaveRequest = $leaveRequest;
        $this->rejectionReason = $rejectionReason;
    }

    public function build()
    {
        return $this->subject('Demande de Congé Rejetée')
                    ->view('emails.leave-request-rejected')
                    ->with([
                        'employeeName' => $this->leaveRequest->user->name,
                        'leaveType' => $this->leaveRequest->leave_type,
                        'startDate' => $this->leaveRequest->start_date,
                        'endDate' => $this->leaveRequest->end_date,
                        'rejectionReason' => $this->rejectionReason,
                        'managerName' => $this->leaveRequest->validator->name ?? 'Manager',
                    ]);
    }
}