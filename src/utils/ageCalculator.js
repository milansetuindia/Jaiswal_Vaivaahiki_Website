export function getTodayDate() {
  return new Date(
    Date.now() + 330 * 60 * 1000
  ).toISOString().slice(0, 10);
}

export function calculateAge(dateOfBirth) {
  if (
    typeof dateOfBirth !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
  ) {
    return "";
  }

  const birthDate = new Date(
    `${dateOfBirth}T00:00:00Z`
  );

  const today = getTodayDate();

  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate.toISOString().slice(0, 10) !== dateOfBirth ||
    dateOfBirth > today
  ) {
    return "";
  }

  let age =
    Number(today.slice(0, 4)) -
    Number(dateOfBirth.slice(0, 4));

  if (today.slice(5) < dateOfBirth.slice(5)) {
    age--;
  }

  return age;
}