
import bcrypt from 'bcrypt';
import { prisma } from '../config/prisma';
import { generateToken } from '../utils/jwt';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

const appError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export const registerUser = async (input: RegisterInput) => {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existingUser) {
    throw appError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  const token = generateToken({
    userId: user.id,
    role: user.role,
  });

  return { user, token };
};

export const loginUser = async (input: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw appError('Invalid email or password', 401);
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash,
  );

  if (!passwordMatches) {
    throw appError('Invalid email or password', 401);
  }

  const token = generateToken({
    userId: user.id,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  };
};
