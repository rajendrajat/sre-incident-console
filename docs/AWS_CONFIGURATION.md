# AWS Configuration & IAM Security

## Recommended Permissions
When running locally, configure an IAM user via `aws configure` (`~/.aws/credentials`). Never hardcode keys in source files or `.env` files committed to Git.

Required read-only actions:
- `ec2:DescribeInstances`
- `ec2:DescribeSecurityGroups`
- `s3:ListAllMyBuckets`
- `ssm:DescribeInstanceInformation`
- `cloudwatch:GetMetricStatistics`

When deployed to AWS EC2 using `infra/main.tf`, Terraform automatically attaches an **IAM Instance Profile** (`ReadOnlyAccess` + `AmazonSSMManagedInstanceCore`) so zero static access keys are stored on the server and SSH port `22` remains closed.
