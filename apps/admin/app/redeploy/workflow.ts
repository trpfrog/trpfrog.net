export const REPOSITORY = 'trpfrog/trpfrog.net'
export const WORKFLOW = 'deploy-trpfrog-net.yml'

/** GitHub Actions の実行一覧。再デプロイの進み具合はここで見る */
export const DEPLOY_RUNS_URL = `https://github.com/${REPOSITORY}/actions/workflows/${WORKFLOW}`
