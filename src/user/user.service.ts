import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto } from 'src/user/dtos/createUser.dto';
import bcrypt from 'bcrypt';
import { UpdateUserRole } from 'src/user/dtos/updateRole.dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        _count: {
          select: {
            orders: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Người dùng không tồn tại');
    }

    return user;
  }

  async create(body: CreateUserDto) {
    const hashedPassword = await bcrypt.hash(body.password, 10);

    return this.prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        password: hashedPassword,
        role: 'USER',
      },
    });
  }

  update(body: UpdateUserRole) {
    const { email, role } = body;

    return this.prisma.user.update({
      where: { email },
      data: {
        role,
      },
    });
  }

  getAll() {
    return this.prisma.user.findMany();
  }
}
