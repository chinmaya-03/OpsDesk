#!/bin/bash
# Saves the Gmail settings for alerts in a Kubernetes Secret, so they are never in Git.

read -p "Gmail address: " EMAIL
read -s -p "Gmail app password: " PASSWORD
echo

kubectl create secret generic alertmanager-email -n monitoring --from-file=alertmanager.yaml=/dev/stdin <<EOF
global:
  smtp_smarthost: smtp.gmail.com:587
  smtp_from: $EMAIL
  smtp_auth_username: $EMAIL
  smtp_auth_password: ${PASSWORD// /}

# Email only the alerts of the opsdesk namespace
route:
  receiver: none
  group_wait: 10s
  routes:
    - receiver: email
      matchers:
        - namespace="opsdesk"

receivers:
  - name: none
  - name: email
    email_configs:
      - to: $EMAIL
        send_resolved: true
EOF
