<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Demande de Congé Rejetée</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .header {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
        }
        .content {
            background-color: #fff;
            padding: 20px;
            border: 1px solid #dee2e6;
            border-radius: 8px;
        }
        .alert {
            background-color: #f8d7da;
            border: 1px solid #f5c6cb;
            color: #721c24;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .details {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            margin: 15px 0;
        }
        .reason-box {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            border-radius: 5px;
            margin: 15px 0;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #dee2e6;
            font-size: 14px;
            color: #6c757d;
        }
        h1 {
            color: #dc3545;
        }
        .highlight {
            font-weight: bold;
            color: #495057;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚫 Demande de Congé Rejetée</h1>
    </div>

    <div class="content">
        <p>Bonjour <strong>{{ $employeeName }}</strong>,</p>

        <div class="alert">
            <strong>Votre demande de congé a été rejetée.</strong>
        </div>

        <div class="details">
            <h3>📋 Détails de la demande :</h3>
            <p><span class="highlight">Type de congé :</span> 
                @switch($leaveType)
                    @case('paid')
                        Congé payé
                        @break
                    @case('sick')
                        Congé maladie
                        @break
                    @case('unpaid')
                        Congé sans solde
                        @break
                    @default
                        {{ $leaveType }}
                @endswitch
            </p>
            <p><span class="highlight">Période :</span> Du {{ \Carbon\Carbon::parse($startDate)->format('d/m/Y') }} au {{ \Carbon\Carbon::parse($endDate)->format('d/m/Y') }}</p>
            <p><span class="highlight">Rejeté par :</span> {{ $managerName }}</p>
            <p><span class="highlight">Date de rejet :</span> {{ \Carbon\Carbon::now()->format('d/m/Y à H:i') }}</p>
        </div>

        @if($rejectionReason)
        <div class="reason-box">
            <h3>💬 Motif du rejet :</h3>
            <p><em>"{{ $rejectionReason }}"</em></p>
        </div>
        @endif

        <p>Si vous avez des questions concernant ce rejet, n'hésitez pas à contacter votre manager ou le service RH.</p>

        <p>Vous pouvez soumettre une nouvelle demande si nécessaire en vous connectant à votre espace personnel.</p>
    </div>

    <div class="footer">
        <p>Cet email a été envoyé automatiquement par le système de gestion des congés.</p>
        <p>Merci de ne pas répondre à cet email.</p>
    </div>
</body>
</html>