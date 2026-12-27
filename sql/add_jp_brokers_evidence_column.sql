-- 2026/12/27追加: 「楽天・SBIで取扱いあり」を自動で付けるときの、調べた日と根拠のURLを残す列
-- Supabase の SQL Editor に貼り付けて、Run を押してください(何度実行しても安全です)。
-- この列がなくても動きますが、あると「最近調べた会社を1週間は調べ直さない」ので、費用と時間を節約できます。
alter table ipo_companies add column if not exists jp_brokers_evidence jsonb default '{}'::jsonb;
