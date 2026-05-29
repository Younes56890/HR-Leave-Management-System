<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class SettingsController extends Controller
{
    /**
     * Update RH settings
     */
    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'leaveQuotas.paid' => 'required|integer|min:0|max:50',
            'leaveQuotas.sick' => 'required|integer|min:0|max:30',
            'leaveQuotas.unpaid' => 'required|integer|min:0|max:20',
            'emailSettings.autoNotifications' => 'required|boolean',
            'emailSettings.managerReminders' => 'required|boolean',
            'emailSettings.weeklyReports' => 'required|boolean',
            'emailSettings.monthlyReports' => 'required|boolean',
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator);
        }

        try {
            // Save settings to database or config file
            $settings = [
                'leave_quotas' => $request->leaveQuotas,
                'email_settings' => $request->emailSettings,
                'hr_policies' => $request->hrPolicies ?? [],
                'updated_at' => now(),
                'updated_by' => auth()->id()
            ];

            // Store in database (you'll need a settings table) or config
            Storage::put('hr_settings.json', json_encode($settings, JSON_PRETTY_PRINT));

            return back()->with('success', 'Paramètres sauvegardés avec succès');
            
        } catch (\Exception $e) {
            \Log::error('Settings update failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors de la sauvegarde']);
        }
    }

    /**
     * Backup system data
     */
    public function backup()
    {
        try {
            $backupData = [
                'users' => \App\Models\User::all(),
                'leave_requests' => \App\Models\LeaveRequest::with('user')->get(),
                'settings' => Storage::exists('hr_settings.json') ? 
                    json_decode(Storage::get('hr_settings.json'), true) : [],
                'created_at' => now()
            ];

            $filename = 'backup_' . date('Y-m-d_H-i-s') . '.json';
            Storage::put("backups/{$filename}", json_encode($backupData, JSON_PRETTY_PRINT));

            return back()->with('success', 'Sauvegarde créée avec succès');
            
        } catch (\Exception $e) {
            \Log::error('Backup failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors de la sauvegarde']);
        }
    }

    /**
     * Clean old data
     */
    public function clean()
    {
        try {
            $twoYearsAgo = now()->subYears(2);
            
            $deletedCount = \App\Models\LeaveRequest::where('created_at', '<', $twoYearsAgo)
                ->whereIn('status', ['approved', 'rejected'])
                ->delete();

            return back()->with('success', "{$deletedCount} anciennes demandes supprimées");
            
        } catch (\Exception $e) {
            \Log::error('Data cleaning failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors du nettoyage']);
        }
    }

    /**
     * Export all data
     */
    public function export()
    {
        try {
            $exportData = [
                'users' => \App\Models\User::all(),
                'leave_requests' => \App\Models\LeaveRequest::with('user')->get(),
                'export_date' => now()
            ];

            $filename = 'export_complete_' . date('Y-m-d_H-i-s') . '.json';
            
            return response()->json($exportData)
                ->header('Content-Disposition', 'attachment; filename="' . $filename . '"');
            
        } catch (\Exception $e) {
            \Log::error('Data export failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return response()->json(['error' => 'Erreur lors de l\'export'], 500);
        }
    }
}