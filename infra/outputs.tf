output "instance_id" {
  value = aws_instance.console_host.id
}

output "console_url" {
  value = "http://${aws_instance.console_host.public_ip}:5173"
}

output "ssm_connect_command" {
  value = "aws ssm start-session --target ${aws_instance.console_host.id} --region ${var.aws_region}"
}
