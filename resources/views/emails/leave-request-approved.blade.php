<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Demande de Congé Approuvée</title>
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
            background-color: #d4edda;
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
        .success-alert {
            background-color: #d1ecf1;
            border: 1px solid #bee5eb;
            color: #0c5460;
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
        .celebration-box {
            background-color: #d4edda;
            border: 1px solid #c3e6cb;
            padding: 15px;
            border-radius: 5px;
            margin: 15px 0;
            text-align: center;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #dee2e6;
            font-size: 14px;
            color: #6c757d;
        }
        h1 {
            color: #28a745;
        }
        .highlight {
            font-weight: bold;
            color: #495057;
        }
        .emoji {
            font-size: 24px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>✅ Demande de Congé Approuvée</h1>
    </div>

    <div class="content">
        <p>Bonjour <strong>{{ $employeeName }}</strong>,</p>

        <div class="success-alert">
            <strong>🎉 Excellente nouvelle ! Votre demande de congé a été approuvée.</strong>
        </div>

        <div class="details">
            <h3>📋 Détails de votre congé approuvé :</h3>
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
            <p><span class="highlight">Approuvé par :</span> {{ $managerName }}</p>
            <p><span class="highlight">Date d'approbation :</span> {{ \Carbon\Carbon::now()->format('d/m/Y à H:i') }}</p>
        </div>

        <div class="celebration-box">
            <div class="emoji">🏖️ 🌟 🎊</div>
            <p><strong>Profitez bien de votre congé !</strong></p>
            <p>Votre demande est maintenant officiellement validée.</p>
        </div>

        <p><strong>Prochaines étapes :</strong></p>
        <ul>
            <li>✅ Votre congé est confirmé dans le système</li>
            <li>✅ Vous pouvez planifier votre absence en toute sérénité</li>
            <li>✅ Pensez à organiser la passation de vos dossiers si nécessaire</li>
        </ul>

        <p>Si vous avez des questions, n'hésitez pas à contacter votre manager ou le service RH.</p>

        <p>Bon congé ! 🌴</p>
    </div>

    <div class="footer">
        <p>Cet email a été envoyé automatiquement par le système de gestion des congés.</p>
        <p>Merci de ne pas répondre à cet email.</p>
    </div>
</body>
</html>