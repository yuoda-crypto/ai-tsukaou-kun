#!/usr/bin/env bash
set -e

# フロントエンドをビルド
cd frontend
npm install
npm run build
cd ..

# バックエンドの依存インストール
cd backend
pip install -r requirements.txt
