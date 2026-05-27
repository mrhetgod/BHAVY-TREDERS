const appDir = process.env.BHAVY_APP_DIR || "/srv/bhavy-traders";
const logDir = process.env.BHAVY_LOG_DIR || "/var/log/bhavy-traders";

module.exports = {
  apps: [
    {
      name: "bhavy-api",
      cwd: appDir,
      script: "npm",
      args: "--prefix apps/api run start:prod",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "700M",
      env_production: {
        NODE_ENV: "production",
        PORT: 4000,
      },
      out_file: `${logDir}/api-out.log`,
      error_file: `${logDir}/api-error.log`,
      time: true,
    },
    {
      name: "bhavy-web",
      cwd: appDir,
      script: "npm",
      args: "--prefix apps/web run start",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "900M",
      env_production: {
        NODE_ENV: "production",
        PORT: 3000,
        HOSTNAME: "0.0.0.0",
      },
      out_file: `${logDir}/web-out.log`,
      error_file: `${logDir}/web-error.log`,
      time: true,
    },
  ],
};
