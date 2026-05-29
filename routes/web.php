<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\SettingsController;
use Illuminate\Support\Facades\Auth;
use App\Http\Controllers\LeaveRequestController;
use App\Http\Controllers\EmployeeController;

Route::get('/', function () {
    return auth()->check() 
        ? redirect()->route('dashboard') 
        : redirect()->route('login');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('/leave-requests', [LeaveRequestController::class, 'store'])->name('leave-requests.store');
    Route::delete('/employee/requests/{id}', [LeaveRequestController::class, 'destroy'])->name('leave-requests.destroy');
    Route::patch('/leave-requests/{id}', [LeaveRequestController::class, 'updateStatus']);
    
});
Route::middleware(['auth'])->group(function () {
    Route::prefix('rh')->group(function () {
        Route::post('employees', [EmployeeController::class, 'store']);
        Route::patch('employees/{employee}', [EmployeeController::class, 'update']);
        Route::delete('employees/{employee}', [EmployeeController::class, 'destroy']);
        Route::patch('employees/{employee}/toggle-status', [EmployeeController::class, 'toggleStatus']);
        Route::get('employees/search', [EmployeeController::class, 'search']);
    });
});
// Add this to your web.php temporarily for debugging
Route::get('/debug-logs', function() {
    $logFile = storage_path('logs/laravel.log');
    
    if (!file_exists($logFile)) {
        return "No log file found";
    }
    
    $logs = file_get_contents($logFile);
    $lines = explode("\n", $logs);
    $recentLogs = array_slice($lines, -50); // Last 50 lines
    
    return '<pre>' . implode("\n", $recentLogs) . '</pre>';
})->middleware('auth');
// HR Settings routes (only accessible by RH role)
Route::middleware(['auth'])->group(function () {
    Route::post('/settings/update', [SettingsController::class, 'update']);
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::post('/settings/backup', [SettingsController::class, 'backup']);
    Route::post('/settings/clean', [SettingsController::class, 'cleanOldData']);
    Route::get('/settings/export', [SettingsController::class, 'exportAllData']);
});// Also add a route to clear logs
Route::get('/clear-logs', function() {
    $logFile = storage_path('logs/laravel.log');
    file_put_contents($logFile, '');
    return "Logs cleared! <a href='/debug-logs'>View logs</a>";
})->middleware('auth');
Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});


require __DIR__.'/auth.php';
