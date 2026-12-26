#!/usr/bin/env bash
set -eu
git init -q .
git -c user.name=eval -c user.email=eval@example.com commit -q --allow-empty -m base
cp -R "$(dirname "$0")/files/." .
